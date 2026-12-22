import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  Ban,
  Banknote,
  Boxes,
  Camera,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Contact,
  Eye,
  EyeOff,
  Image,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  PackageMinus,
  PackagePlus,
  Pencil,
  Plus,
  Receipt,
  Save,
  Search,
  Sun,
  Trash2,
  TriangleAlert,
  Truck,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react';

export type IconName =
  | 'layout-dashboard'
  | 'receipt'
  | 'wallet'
  | 'users'
  | 'camera'
  | 'chevron-left'
  | 'chevron-right'
  | 'contact'
  | 'key-round'
  | 'package'
  | 'package-minus'
  | 'package-plus'
  | 'boxes'
  | 'truck'
  | 'clipboard-check'
  | 'banknote'
  | 'triangle-alert'
  | 'menu'
  | 'moon'
  | 'sun'
  | 'plus'
  | 'search'
  | 'pencil'
  | 'trash-2'
  | 'eye'
  | 'eye-off'
  | 'save'
  | 'x'
  | 'image'
  | 'upload'
  | 'log-out'
  | 'arrow-left'
  | 'arrow-up'
  | 'arrow-down'
  | 'arrow-up-down'
  | 'ban';

const ICON_MAP = {
  'layout-dashboard': LayoutDashboard,
  receipt: Receipt,
  wallet: Wallet,
  users: Users,
  camera: Camera,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  contact: Contact,
  'key-round': KeyRound,
  package: Package,
  'package-minus': PackageMinus,
  'package-plus': PackagePlus,
  boxes: Boxes,
  truck: Truck,
  'clipboard-check': ClipboardCheck,
  banknote: Banknote,
  'triangle-alert': TriangleAlert,
  menu: Menu,
  moon: Moon,
  sun: Sun,
  plus: Plus,
  search: Search,
  pencil: Pencil,
  'trash-2': Trash2,
  eye: Eye,
  'eye-off': EyeOff,
  save: Save,
  x: X,
  image: Image,
  upload: Upload,
  'log-out': LogOut,
  'arrow-left': ArrowLeft,
  'arrow-up': ArrowUp,
  'arrow-down': ArrowDown,
  'arrow-up-down': ArrowUpDown,
  ban: Ban,
} as const;

interface IconProps {
  name: IconName;
  className?: string;
}

export function Icon({ name, className }: IconProps) {
  const Component = ICON_MAP[name];
  return <Component className={className} strokeWidth={2} aria-hidden="true" />;
}
