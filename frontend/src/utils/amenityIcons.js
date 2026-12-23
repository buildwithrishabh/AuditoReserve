import {
  Projector,
  Volume2,
  Wifi,
  Snowflake,
  Tv,
  Mic,
  Armchair,
  Zap,
  Car,
  Sparkles,
  Accessibility,
  Video,
  DoorOpen,
  Lightbulb,
  CheckCircle2,
} from 'lucide-react';

const ICON_RULES = [
  { test: /projector|screen|slide/i, icon: Projector },
  { test: /led|display|monitor|tv/i, icon: Tv },
  { test: /sound|audio|dolby|speaker|acoustic/i, icon: Volume2 },
  { test: /mic|podium|teleprompter/i, icon: Mic },
  { test: /wi-?fi|internet|network/i, icon: Wifi },
  { test: /\bac\b|air\s*condition|cool|hvac/i, icon: Snowflake },
  { test: /seat|chair|cushion|auditorium/i, icon: Armchair },
  { test: /green\s*room|backstage|dressing/i, icon: DoorOpen },
  { test: /power|backup|generator|ups/i, icon: Zap },
  { test: /park/i, icon: Car },
  { test: /wheelchair|accessib|ramp/i, icon: Accessibility },
  { test: /stream|camera|record|video/i, icon: Video },
  { test: /light|stage/i, icon: Lightbulb },
  { test: /vip|lounge|decor/i, icon: Sparkles },
];

export function getAmenityIcon(label) {
  if (!label || typeof label !== 'string') return CheckCircle2;
  const match = ICON_RULES.find((rule) => rule.test.test(label));
  return match ? match.icon : CheckCircle2;
}
