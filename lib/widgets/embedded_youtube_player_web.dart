// ignore_for_file: avoid_web_libraries_in_flutter, deprecated_member_use

import 'dart:html' as html;
import 'dart:ui_web' as ui_web;

import 'package:flutter/material.dart';

class EmbeddedYoutubePlayer extends StatefulWidget {
  const EmbeddedYoutubePlayer({required this.videoId, super.key});

  final String videoId;

  @override
  State<EmbeddedYoutubePlayer> createState() => _EmbeddedYoutubePlayerState();
}

class _EmbeddedYoutubePlayerState extends State<EmbeddedYoutubePlayer> {
  late final String _viewType;

  @override
  void initState() {
    super.initState();
    _viewType = 'talapker-youtube-${widget.videoId}-${identityHashCode(this)}';
    ui_web.platformViewRegistry.registerViewFactory(_viewType, (_) {
      final frame = html.IFrameElement()
        ..src =
            'https://www.youtube-nocookie.com/embed/${widget.videoId}?rel=0&playsinline=1'
        ..allow =
            'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
        ..setAttribute('allowfullscreen', 'true')
        ..style.border = '0'
        ..style.width = '100%'
        ..style.height = '100%';
      return frame;
    });
  }

  @override
  Widget build(BuildContext context) => AspectRatio(
        aspectRatio: 16 / 9,
        child: HtmlElementView(viewType: _viewType),
      );
}
