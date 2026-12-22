# Gutter Grand Prix
Webcam-steered kart racing for 1 to 4 players on one screen.

Run locally: `python3 -m http.server 8000` in this folder, then open http://localhost:8000
(the camera needs localhost or https; opening index.html directly will not work).

On a phone, tap "Play sideways" and prop it up in landscape so the camera fits more players. If the phone cannot rotate its own screen (iPhone, or rotation lock on), hold it with its top edge to the left. The phone also needs https (localhost only works on the same device).

- `js/track.js` track shapes, `js/world.js` scenery and karts, `js/traps.js` track traps, `js/party.js` cup ceremony, `js/input.js` gestures and keys, `js/pose-*.js` tracking, `js/sound.js` synthesised noises, `js/voice.js` what the racers shout (add your own lines there), `js/game.js` racing and screens
- `vendor/` three.js 0.147, MediaPipe Tasks Vision 0.10.14 and the pose_landmarker_lite model
- `audio/race.mp3` race music supplied by the owner; check you hold the rights before sharing the game publicly
