import 'dart:async';
import 'dart:typed_data';

import 'package:audioplayers/audioplayers.dart';

/// Plays the OpenAI voice (MP3 from the server) on Android and iOS.
class MobileSpeech {
  final AudioPlayer _player = AudioPlayer();
  StreamSubscription<void>? _completeSub;
  Completer<void>? _done;

  /// Completes when playback ends or [stop] is called.
  Future<void> play(List<int> mp3) async {
    await stop();
    final done = Completer<void>();
    _done = done;
    _completeSub ??= _player.onPlayerComplete.listen((_) => _finish());
    await _player.play(BytesSource(Uint8List.fromList(mp3), mimeType: 'audio/mpeg'));
    // Never wait forever if the platform misses the completion event.
    await done.future.timeout(const Duration(minutes: 3), onTimeout: () {});
  }

  void _finish() {
    final done = _done;
    _done = null;
    if (done != null && !done.isCompleted) done.complete();
  }

  Future<void> stop() async {
    _finish();
    try {
      await _player.stop();
    } catch (_) {}
  }
}
