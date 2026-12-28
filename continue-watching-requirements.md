# TVmod | Episode navigation from Continue Watching

Draft for review

## Problem and intended outcome

An episode launched from Continue Watching plays, but the player lacks the Previous and Next controls available from the series page. Viewers should be able to change episodes without leaving the player.

## Functional requirements

- FR1. Launch the selected episode directly and preserve the existing resume settings and saved position behavior.
- FR2. Use the same series, season, episode order, controls and remote navigation as playback from the series page. The order of Continue Watching items must have no effect.
- FR3. Keep the existing Play and Stay here confirmation and season boundary messages. Refresh both navigation targets after each switch.
- FR4. If the season list cannot be retrieved, allow playback of the selected episode when its stream is available. Prevent navigation to unrelated content.

## Acceptance criteria

Use a series with two seasons and at least three episodes in season 1. Save S1E2 at 05:00 with resume enabled. Place an unrelated title beside it in Continue Watching. Run AC1 after restarting the app without opening the series page.

| ID | Action | Expected result |
| --- | --- | --- |
| AC1 | Open S1E2 from Continue Watching and show player controls. | S1E2 resumes from the saved position using the usual resume flow. Both Previous and Next are visible and reachable with the TV remote. |
| AC2 | From S1E2, select Next and choose Play. | The prompt names S1E3. Playback switches to S1E3 and the player shows its title. |
| AC3 | From S1E3 after AC2, select Previous and choose Play. Repeat from S1E2. | The first prompt and playback target S1E2. The second prompt and playback target S1E1. |
| AC4 | From S1E2, select either direction and choose Stay here. Test both directions separately. | S1E2 remains selected without restarting. Remote focus returns to Play/Pause. |
| AC5 | Select Previous on the first episode and Next on the last episode of season 1. | The player displays the corresponding first or last episode of the season message. Playback stays on the current episode even when season 2 exists. |
| AC6 | Use a season whose available episodes are E1 and E3. Select Next from E1 and confirm. | E3 plays, matching the series page order. No missing episode or unrelated history item is selected. |
| AC7 | Make the season list unavailable while keeping the saved episode playable. Launch it from Continue Watching. | The episode plays. Neither direction can start a different title or use a previously opened series list. |
| AC8 | Open a movie from Continue Watching, then open S1E2 from the series page. | The movie has no episode controls. The series page retains its existing episode navigation and confirmation behavior. |

## Decisions pending

1. Should navigation stop at season boundaries as it does today, or continue across seasons?
2. Should the existing confirmation appear for every episode change, or should selection switch immediately?
3. If the season list is unavailable, should the controls be hidden or disabled with a message?
