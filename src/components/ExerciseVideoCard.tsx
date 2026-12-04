import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useEvent } from "expo";
import { VideoView, useVideoPlayer, type VideoSource } from "expo-video";
import type { CatalogExercise } from "movekit";

import type { ResolvedExpoMedia } from "../lib/media";

interface ActiveVideoPlayerProps {
  source: VideoSource;
  reduceMotion: boolean;
  userTapped: boolean;
  onFirstFrame: () => void;
  onPlayingChange: (playing: boolean) => void;
  onErrorChange: (errored: boolean) => void;
}

function ActiveVideoPlayer({
  source,
  reduceMotion,
  userTapped,
  onFirstFrame,
  onPlayingChange,
  onErrorChange,
}: ActiveVideoPlayerProps) {
  const player = useVideoPlayer(source, (instance) => {
    instance.loop = true;
    instance.muted = true;
    instance.audioMixingMode = "mixWithOthers";
  });

  const { status } = useEvent(player, "statusChange", { status: player.status });
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });

  const hasError = status === "error";
  const shouldPlay = !hasError && (!reduceMotion || userTapped);

  useEffect(() => {
    onErrorChange(hasError);
  }, [hasError, onErrorChange]);

  useEffect(() => {
    onPlayingChange(isPlaying);
  }, [isPlaying, onPlayingChange]);

  useEffect(() => {
    if (shouldPlay) {
      player.play();
    } else {
      player.pause();
    }
  }, [shouldPlay, player]);

  if (hasError) {
    return null;
  }

  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      nativeControls={false}
      allowsFullscreen={false}
      allowsPictureInPicture={false}
      playsInline
      contentFit="contain"
      onFirstFrameRender={onFirstFrame}
    />
  );
}

function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) {
        setReduceMotion(enabled);
      }
    });
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return reduceMotion;
}

export interface ExerciseVideoCardProps {
  exercise: CatalogExercise;
  media: ResolvedExpoMedia;
  isActive: boolean;
  onPress: () => void;
}

export function ExerciseVideoCard({
  exercise,
  media,
  isActive,
  onPress,
}: ExerciseVideoCardProps) {
  const isDark = useColorScheme() === "dark";
  const reduceMotion = useReduceMotion();
  const [userTapped, setUserTapped] = useState(false);
  const [firstFrameRendered, setFirstFrameRendered] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  useEffect(() => {
    if (!isActive) {
      setFirstFrameRendered(false);
      setIsPlaying(false);
      setVideoFailed(false);
    }
  }, [isActive]);

  const showPosterOverlay = !isActive || videoFailed || (!firstFrameRendered && !isPlaying);
  const difficultyColors = getDifficultyColors(exercise.difficulty, isDark);

  return (
    <Pressable
      onPress={() => {
        setUserTapped(true);
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${exercise.name}, ${exercise.difficulty}`}
      style={[
        styles.card,
        {
          backgroundColor: isDark ? "#151922" : "#FFFFFF",
          borderColor: isActive
            ? isDark
              ? "#38BDF8"
              : "#0284C7"
            : isDark
              ? "#252B37"
              : "#E5E7EB",
        },
      ]}
    >
      <View
        style={[
          styles.mediaFrame,
          { backgroundColor: isDark ? "#0D1117" : "#F3F4F6" },
        ]}
      >
        {isActive ? (
          <ActiveVideoPlayer
            source={media.videoSource}
            reduceMotion={reduceMotion}
            userTapped={userTapped}
            onFirstFrame={() => setFirstFrameRendered(true)}
            onPlayingChange={setIsPlaying}
            onErrorChange={setVideoFailed}
          />
        ) : null}

        {showPosterOverlay ? (
          media.posterSource && !posterFailed ? (
            <Image
              source={media.posterSource}
              style={StyleSheet.absoluteFill}
              resizeMode="contain"
              onError={() => setPosterFailed(true)}
            />
          ) : (
            <View style={styles.posterFallback}>
              <Text
                style={[
                  styles.posterFallbackText,
                  { color: isDark ? "#9CA3AF" : "#4B5563" },
                ]}
              >
                {exercise.name}
              </Text>
            </View>
          )
        ) : null}

        <View style={styles.topOverlayRow}>
          {media.isPreview ? (
            <View style={styles.overlayBadge}>
              <Text style={styles.overlayBadgeText}>Preview</Text>
            </View>
          ) : null}
          {!isActive ? (
            <View style={styles.overlayBadge}>
              <Text style={styles.overlayBadgeText}>Tap to play</Text>
            </View>
          ) : null}
        </View>

        {exercise.durationSeconds > 0 ? (
          <View style={styles.durationBadge}>
            <Text style={styles.overlayBadgeText}>
              {exercise.durationSeconds.toFixed(1)}s
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text
            style={[styles.title, { color: isDark ? "#F9FAFB" : "#111827" }]}
            numberOfLines={2}
          >
            {exercise.name}
          </Text>
          <View
            style={[
              styles.difficultyPill,
              { backgroundColor: difficultyColors.background },
            ]}
          >
            <Text
              style={[styles.difficultyText, { color: difficultyColors.text }]}
            >
              {capitalize(exercise.difficulty)}
            </Text>
          </View>
        </View>

        {exercise.aliases.length > 0 ? (
          <Text
            style={[styles.aliases, { color: isDark ? "#9CA3AF" : "#6B7280" }]}
            numberOfLines={1}
          >
            {exercise.aliases.slice(0, 2).join(", ")}
          </Text>
        ) : null}

        <View style={styles.badgesRow}>
          {exercise.primaryMuscles.map((muscle) => (
            <View
              key={`primary-${muscle}`}
              style={[
                styles.badge,
                { backgroundColor: isDark ? "#0C4A6E" : "#E0F2FE" },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { color: isDark ? "#BAE6FD" : "#0369A1" },
                ]}
              >
                {muscle}
              </Text>
            </View>
          ))}

          {exercise.secondaryMuscles.map((muscle) => (
            <View
              key={`secondary-${muscle}`}
              style={[
                styles.badge,
                { backgroundColor: isDark ? "#1F2937" : "#F3F4F6" },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { color: isDark ? "#D1D5DB" : "#4B5563" },
                ]}
              >
                {muscle}
              </Text>
            </View>
          ))}

          {exercise.equipment.map((item) => {
            const label =
              exercise.implementsNeeded === 2 &&
              (item === "Dumbbell" || item === "Kettlebell")
                ? `${item} x2`
                : item;
            return (
              <View
                key={`equip-${item}`}
                style={[
                  styles.badge,
                  { backgroundColor: isDark ? "#312E81" : "#EEF2FF" },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    { color: isDark ? "#C7D2FE" : "#4338CA" },
                  ]}
                >
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </Pressable>
  );
}

function capitalize(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Beginner";
  }
  return `${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1).toLowerCase()}`;
}

function getDifficultyColors(
  difficulty: string,
  isDark: boolean,
): { background: string; text: string } {
  const normalized = difficulty.trim().toLowerCase();
  if (normalized === "advanced") {
    return isDark
      ? { background: "#451A1A", text: "#FCA5A5" }
      : { background: "#FEE2E2", text: "#B91C1C" };
  }
  if (normalized === "intermediate") {
    return isDark
      ? { background: "#422C0E", text: "#FCD34D" }
      : { background: "#FEF3C7", text: "#B45309" };
  }
  return isDark
    ? { background: "#0E3A2A", text: "#6EE7B7" }
    : { background: "#D1FAE5", text: "#047857" };
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: 14,
  },
  mediaFrame: {
    width: "100%",
    aspectRatio: 16 / 9,
    position: "relative",
    overflow: "hidden",
  },
  posterFallback: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  posterFallbackText: {
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
  topOverlayRow: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    gap: 6,
  },
  durationBadge: {
    position: "absolute",
    right: 10,
    bottom: 10,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  overlayBadge: {
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  overlayBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },
  body: {
    padding: 14,
    gap: 8,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
  },
  difficultyPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  difficultyText: {
    fontSize: 11,
    fontWeight: "600",
  },
  aliases: {
    fontSize: 12,
  },
  badgesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 2,
  },
  badge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "500",
  },
});
