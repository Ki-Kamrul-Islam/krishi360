import {
  LayoutDashboard, Map, Leaf, Repeat, Mountain, Sprout, FlaskConical, Bug, Droplets, Users, Tractor,
  TrendingUp, Wallet, BarChart3, Landmark, Boxes, Wheat, Warehouse, Truck, UserRound, ShoppingCart,
  CalendarDays, ListChecks, Bell, FileText, Bot, UserCog, Languages, Palette, Settings,
} from 'lucide-react';

// Single source of truth for sidebar, routes and breadcrumbs.
// `phase` = development phase in which the module gets built (placeholder until then).
export const NAV = [
  { key: 'overview', items: [{ key: 'dashboard', path: '/dashboard', icon: LayoutDashboard, phase: 1 }] },
  {
    key: 'farm',
    items: [
      { key: 'land', path: '/land', icon: Map, phase: 2 },
      { key: 'crops', path: '/crops', icon: Leaf, phase: 2 },
      { key: 'planning', path: '/crop-planning', icon: Repeat, phase: 7 },
      { key: 'soil', path: '/soil', icon: Mountain, phase: 3 },
    ],
  },
  {
    key: 'operations',
    items: [
      { key: 'seeds', path: '/seeds', icon: Sprout, phase: 3 },
      { key: 'fertilizers', path: '/fertilizers', icon: FlaskConical, phase: 3 },
      { key: 'pesticides', path: '/pesticides', icon: Bug, phase: 3 },
      { key: 'irrigation', path: '/irrigation', icon: Droplets, phase: 3 },
      { key: 'workers', path: '/workers', icon: Users, phase: 4 },
      { key: 'equipment', path: '/equipment', icon: Tractor, phase: 4 },
    ],
  },
  {
    key: 'finance',
    items: [
      { key: 'income', path: '/income', icon: TrendingUp, phase: 6 },
      { key: 'expenses', path: '/expenses', icon: Wallet, phase: 6 },
      { key: 'profitLoss', path: '/profit-loss', icon: BarChart3, phase: 6 },
      { key: 'loans', path: '/loans', icon: Landmark, phase: 6 },
    ],
  },
  {
    key: 'inventory',
    items: [
      { key: 'inventory', path: '/inventory', icon: Boxes, phase: 5 },
      { key: 'harvest', path: '/harvest', icon: Wheat, phase: 5 },
      { key: 'storage', path: '/storage', icon: Warehouse, phase: 5 },
      { key: 'suppliers', path: '/suppliers', icon: Truck, phase: 5 },
      { key: 'customers', path: '/customers', icon: UserRound, phase: 6 },
      { key: 'sales', path: '/sales', icon: ShoppingCart, phase: 6 },
    ],
  },
  {
    key: 'tools',
    items: [
      { key: 'calendar', path: '/calendar', icon: CalendarDays, phase: 7 },
      { key: 'tasks', path: '/tasks', icon: ListChecks, phase: 4 },
      { key: 'reminders', path: '/reminders', icon: Bell, phase: 7 },
      { key: 'reports', path: '/reports', icon: FileText, phase: 8 },
      { key: 'ai', path: '/ai-assistant', icon: Bot, phase: 10 },
    ],
  },
  {
    key: 'settings',
    items: [
      { key: 'users', path: '/settings/users', icon: UserCog, phase: 9 },
      { key: 'language', path: '/settings/language', icon: Languages, phase: 1 },
      { key: 'theme', path: '/settings/theme', icon: Palette, phase: 1 },
      { key: 'farmSettings', path: '/settings/farm', icon: Settings, phase: 1 },
    ],
  },
];

export const ALL_ITEMS = NAV.flatMap((g) => g.items.map((item) => ({ ...item, group: g.key })));

// Also matches detail pages such as /land/abc123 -> the Land item.
export const findNav = (pathname) =>
  ALL_ITEMS.find((i) => pathname === i.path || pathname.startsWith(`${i.path}/`)) || null;
