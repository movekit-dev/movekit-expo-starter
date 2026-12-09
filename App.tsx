import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
  type ViewToken,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import type { CatalogExercise } from "movekit";

import { ExerciseVideoCard } from "./src/components/ExerciseVideoCard";
import {
  ACTIVE_MEDIA_MODE,
  createExpoMediaResolver,
  extractPrimaryMuscles,
  fetchExerciseCatalog,
  filterExercises,
  type ExerciseDatabaseCatalog,
} from "./src/lib/media";

function ExerciseBrowserScreen() {
  const isDark = useColorScheme() === "dark";
  const [catalog, setCatalog] = useState<ExerciseDatabaseCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const loadCatalog = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchExerciseCatalog(undefined, signal);
      setCatalog(data);
      setActiveId((prev) => prev ?? data.exercises[0]?.id ?? null);
    } catch (err) {
      if (signal?.aborted) {
        return;
      }
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadCatalog(controller.signal);
    return () => controller.abort();
  }, [loadCatalog]);

  const resolver = useMemo(() => {
    if (!catalog) {
      return null;
    }
    return createExpoMediaResolver({
      mode: ACTIVE_MEDIA_MODE,
      catalog,
    });
  }, [catalog]);

  const muscles = useMemo(
    () => (catalog ? extractPrimaryMuscles(catalog.exercises) : []),
    [catalog],
  );

  const filteredExercises = useMemo(
    () => (catalog ? filterExercises(catalog.exercises, query, selectedMuscle) : []),
    [catalog, query, selectedMuscle],
  );

  useEffect(() => {
    if (filteredExercises.length === 0) {
      setActiveId(null);
      return;
    }
    if (!filteredExercises.some((item) => item.id === activeId)) {
      setActiveId(filteredExercises[0].id);
    }
  }, [filteredExercises, activeId]);

  // Mount an active expo-video player only for the primary visible row so
  // scrolling across the full catalog never exhausts hardware video decoders.
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 65 }).current;
  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken<CatalogExercise>[] }) => {
      const firstVisible = viewableItems.find((token) => token.isViewable && token.item);
      if (firstVisible?.item) {
        setActiveId(firstVisible.item.id);
      }
    },
  ).current;

  const renderItem = useCallback(
    ({ item }: { item: CatalogExercise }) => {
      if (!resolver) {
        return null;
      }
      const media = resolver.resolve(item);
      return (
        <ExerciseVideoCard
          exercise={item}
          media={media}
          isActive={item.id === activeId}
          onPress={() => {
            setActiveId((current) => (current === item.id ? null : item.id));
          }}
        />
      );
    },
    [resolver, activeId],
  );

  const colors = {
    bg: isDark ? "#0B0E14" : "#F8FAFC",
    surface: isDark ? "#151922" : "#FFFFFF",
    border: isDark ? "#252B37" : "#E2E8F0",
    text: isDark ? "#F9FAFB" : "#0F172A",
    muted: isDark ? "#9CA3AF" : "#64748B",
    chipActiveBg: isDark ? "#38BDF8" : "#0284C7",
    chipActiveText: isDark ? "#082F49" : "#FFFFFF",
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? "light" : "dark"} />

      <View style={styles.header}>
        <Text style={[styles.heading, { color: colors.text }]}>MoveKit Exercises</Text>
        <Text style={[styles.subheading, { color: colors.muted }]}>
          {catalog
            ? `${filteredExercises.length} of ${catalog.count} exercises (${ACTIVE_MEDIA_MODE} mode)`
            : "Loading MoveKit exercise catalog..."}
        </Text>
      </View>

      <View style={styles.searchWrap}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search name or alias (e.g. Bench Press, RDL, Pull Ups)"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
          style={[
            styles.searchInput,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
        />
      </View>

      {muscles.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsContent}
          style={styles.chipsScroll}
        >
          <Pressable
            onPress={() => setSelectedMuscle(null)}
            style={[
              styles.chip,
              {
                backgroundColor:
                  selectedMuscle === null ? colors.chipActiveBg : colors.surface,
                borderColor:
                  selectedMuscle === null ? colors.chipActiveBg : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color:
                    selectedMuscle === null ? colors.chipActiveText : colors.text,
                },
              ]}
            >
              All
            </Text>
          </Pressable>

          {muscles.map((muscle) => {
            const active = selectedMuscle === muscle;
            return (
              <Pressable
                key={muscle}
                onPress={() => setSelectedMuscle(active ? null : muscle)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.chipActiveBg : colors.surface,
                    borderColor: active ? colors.chipActiveBg : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? colors.chipActiveText : colors.text },
                  ]}
                >
                  {muscle}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.chipActiveBg} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={[styles.errorTitle, { color: colors.text }]}>
            Could not load exercises
          </Text>
          <Text style={[styles.errorMessage, { color: colors.muted }]}>{error}</Text>
          <Pressable
            onPress={() => void loadCatalog()}
            style={[styles.button, { backgroundColor: colors.chipActiveBg }]}
          >
            <Text style={[styles.buttonText, { color: colors.chipActiveText }]}>
              Retry
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filteredExercises}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={5}
          maxToRenderPerBatch={5}
          windowSize={7}
          removeClippedSubviews
          viewabilityConfig={viewabilityConfig}
          onViewableItemsChanged={onViewableItemsChanged}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                No exercises match your search.
              </Text>
              <Pressable
                onPress={() => {
                  setQuery("");
                  setSelectedMuscle(null);
                }}
                style={[styles.button, { borderColor: colors.border, borderWidth: 1 }]}
              >
                <Text style={[styles.buttonText, { color: colors.text }]}>
                  Clear filters
                </Text>
              </Pressable>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ExerciseBrowserScreen />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  heading: {
    fontSize: 24,
    fontWeight: "800",
  },
  subheading: {
    marginTop: 2,
    fontSize: 13,
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  chipsScroll: {
    flexGrow: 0,
    marginBottom: 8,
  },
  chipsContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 32,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 10,
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: "700",
  },
  errorMessage: {
    fontSize: 14,
    textAlign: "center",
  },
  emptyWrap: {
    alignItems: "center",
    paddingVertical: 48,
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
  },
  button: {
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
