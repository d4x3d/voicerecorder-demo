import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import {
  useAudioRecorder,
  useAudioRecorderState,
  setAudioModeAsync,
  AudioModule,
  RecordingPresets,
  createAudioPlayer,
} from 'expo-audio';
import { Mic, Square, Play, Pause } from 'lucide-react-native';

export default function AudioRecorder() {
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerDuration, setPlayerDuration] = useState(0);

  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder);

  useEffect(() => {
    setupAudio();
  }, []);

  async function setupAudio() {
    try {
      const status = await AudioModule.requestRecordingPermissionsAsync();
      if (!status.granted) {
        setError('Microphone permission not granted');
      }

      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });
    } catch (err) {
      setError('Failed to setup audio: ' + (err as Error).message);
      console.error('Failed to setup audio', err);
    }
  }

  async function startRecording() {
    try {
      setError(null);

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
    } catch (err) {
      setError('Failed to start recording: ' + (err as Error).message);
      console.error('Failed to start recording', err);
    }
  }

  async function stopRecording() {
    try {
      await audioRecorder.stop();
      const uri = audioRecorder.uri;
      if (uri) {
        setRecordingUri(uri);
      }
    } catch (err) {
      setError('Failed to stop recording: ' + (err as Error).message);
      console.error('Failed to stop recording', err);
    }
  }

  async function playSound() {
    if (!recordingUri) return;

    try {
      setError(null);
      setIsPlaying(true);

      const player = createAudioPlayer({ uri: recordingUri });

      player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) {
          setIsPlaying(false);
          player.remove();
        }
      });

      player.play();
    } catch (err) {
      setError('Failed to play recording: ' + (err as Error).message);
      console.error('Failed to play sound', err);
      setIsPlaying(false);
    }
  }

  const getStatusText = () => {
    if (recorderState.isRecording) {
      const seconds = Math.floor(recorderState.durationMillis / 1000);
      return `Recording... ${seconds}s`;
    }
    if (isPlaying) {
      return 'Playing...';
    }
    if (recordingUri) {
      return 'Recording saved. Ready to play.';
    }
    return 'Ready to record';
  };

  const getStatusColor = () => {
    if (recorderState.isRecording) return '#ef4444';
    if (isPlaying) return '#10b981';
    if (recordingUri) return '#3b82f6';
    return '#6b7280';
  };

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <Text style={styles.webWarning}>
          Audio recording is not fully supported on web.{'\n'}
          Please test on iOS or Android devices.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Voice Recorder</Text>
        <Text style={styles.subtitle}>Test your audio recording quality</Text>
      </View>

      <View style={styles.statusContainer}>
        <View style={[styles.statusIndicator, { backgroundColor: getStatusColor() }]} />
        <Text style={styles.statusText}>{getStatusText()}</Text>
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.micContainer}>
        <View style={[styles.micCircle, recorderState.isRecording && styles.micCircleActive]}>
          <Mic
            size={64}
            color={recorderState.isRecording ? '#ef4444' : '#1f2937'}
            strokeWidth={2}
          />
        </View>
      </View>

      <View style={styles.controls}>
        {!recorderState.isRecording ? (
          <TouchableOpacity
            style={[styles.button, styles.recordButton]}
            onPress={startRecording}
          >
            <Mic size={24} color="#ffffff" strokeWidth={2} />
            <Text style={styles.buttonText}>Start Recording</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.button, styles.stopButton]}
            onPress={stopRecording}
          >
            <Square size={24} color="#ffffff" strokeWidth={2} />
            <Text style={styles.buttonText}>Stop Recording</Text>
          </TouchableOpacity>
        )}

        {recordingUri && !recorderState.isRecording && (
          <TouchableOpacity
            style={[styles.button, styles.playButton]}
            onPress={playSound}
            disabled={isPlaying}
          >
            <Play size={24} color="#ffffff" strokeWidth={2} />
            <Text style={styles.buttonText}>
              {isPlaying ? 'Playing...' : 'Play Recording'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
    padding: 24,
  },
  header: {
    marginTop: 60,
    marginBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  micContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  micCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  micCircleActive: {
    backgroundColor: '#fee2e2',
    shadowColor: '#ef4444',
    shadowOpacity: 0.3,
  },
  controls: {
    gap: 16,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  recordButton: {
    backgroundColor: '#3b82f6',
  },
  stopButton: {
    backgroundColor: '#ef4444',
  },
  playButton: {
    backgroundColor: '#10b981',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  errorContainer: {
    backgroundColor: '#fee2e2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  errorText: {
    color: '#991b1b',
    fontSize: 14,
    textAlign: 'center',
  },
  webWarning: {
    fontSize: 18,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 100,
    lineHeight: 28,
  },
});
