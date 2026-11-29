# Character staging by the water

The user asked for a larger dry foreground for a character, with visually important water behind it. Trees may give way where they block that view. The previous waterfront composition is recoverable at commit `8ec0d98`. [Matched before renders](staging-before)

The authored camera anchors a dry ellipse shared by the terrain, water and prop placement. It preserves a low ground cover across the staging floor and clears tall props and tree trunks from its center. Selected trunks near the midground opening give way while the side groves continue to frame the shot.

The first round broadened the lake and river and pulled the ocean shore behind the clearing. Georgia gained an open central floor with the river visible behind it. Puget's lake still filled too much of the lower frame, a major staging defect. The second round moved the lake basin farther back and turned the nearer part of the river farther right. Retain the second composition for review. Its lake shore ends about 50 pixels higher near the center of the 640 × 360 capture than in round one, and the river remains visible behind the staging floor. [First round](staging-round-1) · [Before and after](staging-comparison.jpg)

The primary agent inspected the Puget horizon, distant ridges, foreground shade and reflective midground. The matched views hold pose, lens, lighting and seed, and the original Puget setting still renders pixel-identically. Georgia stayed at 22 draw calls and went from 902,218 to 889,086 triangles in the software-rendered touch layout. [Verification](staging-verification.json) · [Georgia touch-layout check](staging-mobile-final) · [Puget seed 91 holdout](staging-holdout)
