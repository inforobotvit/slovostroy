import {
  BookOpen,
  Compass,
  Feather,
  FlaskConical,
  HelpCircle,
  LayoutGrid,
  Layers,
  MessageSquare,
  Mountain,
  Smile,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';

export function ModuleIcon({ name, size = 18 }: { name: string; size?: number }) {
  const props = { size, strokeWidth: 1.75, 'aria-hidden': true as const };
  switch (name) {
    case 'layers':
      return <Layers {...props} />;
    case 'compass':
      return <Compass {...props} />;
    case 'mountain':
      return <Mountain {...props} />;
    case 'users':
      return <Users {...props} />;
    case 'feather':
      return <Feather {...props} />;
    case 'message':
      return <MessageSquare {...props} />;
    case 'masks':
      return <Smile {...props} />;
    case 'quiz':
      return <HelpCircle {...props} />;
    case 'grid':
      return <LayoutGrid {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'flask':
      return <FlaskConical {...props} />;
    case 'spark':
      return <Sparkles {...props} />;
    default:
      return <BookOpen {...props} />;
  }
}
