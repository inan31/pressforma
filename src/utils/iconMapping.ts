import { 
  Zap, Wifi, Snowflake, Building2, Wrench, Car, TreePine, Printer, Anchor, 
  Laptop, Package, Shirt, Sparkles, UtensilsCrossed, Wheat, Scissors, Truck, 
  GraduationCap, Shield, Camera, MapPin, Heart, FlaskConical, LucideIcon,
  Briefcase, Settings, Hammer, Plug, Monitor, Cpu, Database, Globe, 
  Phone, Radio, Tv, Headphones, Music, Palette, PenTool, Layers,
  Home, Factory, Warehouse, Store, Building, Box, Boxes, Wrench as ToolIcon,
  Thermometer, Wind, Droplets, Flame, Sun, Moon, Cloud, CloudRain,
  Users, User, UserCheck, UserPlus, Award, Medal, Trophy, Star,
  BookOpen, FileText, Folder, File, Clipboard, Calendar, Clock, Timer,
  DollarSign, CreditCard, Wallet, PiggyBank, TrendingUp, BarChart, PieChart,
  Search, Filter, SortAsc, SortDesc, List, Grid, Layout,
  MessageCircle, MessageSquare, Mail, Send, Share, Link, ExternalLink,
  Play, Pause, StopCircle, SkipBack, SkipForward, Volume2, Mic,
  Image, Video, Film, Clapperboard, Camera as CameraIcon, Aperture,
  Navigation, Compass, Map, Route, Locate, Target,
  Lock, Unlock, Key, ShieldCheck, ShieldAlert, AlertTriangle, AlertCircle,
  Check, CheckCircle, X, XCircle, Plus, Minus, RefreshCw, RotateCw,
  ArrowUp, ArrowDown, ArrowLeft, ArrowRight, ChevronUp, ChevronDown,
  Minimize2, Maximize2, ZoomIn, ZoomOut, Move, Grab,
  Trash2, Edit, Copy, ClipboardPaste, Save, Download, Upload, Import,
  Loader2, MoreHorizontal, MoreVertical, Menu, Grid3X3, LayoutGrid,
  HelpCircle, Info, Activity, Gauge, Power, ToggleLeft, ToggleRight,
  HardHat,
  // Additional icons used in DB
  Megaphone, Lightbulb, Sticker, PanelTop, PartyPopper, Expand, ScrollText,
  Type, Gift, HeartPulse, Tag, Barcode, Banknote, Beef, Bike, BookMarked,
  Bus, Cake, CalendarCheck, CalendarDays, CalendarRange, Circle, CircleDot,
  ClipboardList, Coffee, Cookie, Eye, FileHeart, FolderOpen, Frame, Gem,
  GlassWater, Hospital, IdCard, LayoutDashboard, Leaf, Library, Newspaper,
  PenLine, Pill, Pizza, Receipt, RectangleHorizontal, Scan, Shapes,
  ShoppingBag, Square, Flag
} from "lucide-react";

// Icon name to component mapping
export const iconMap: Record<string, LucideIcon> = {
  // Power & Electrical
  Zap, Plug, Power,
  
  // Networking & IT
  Wifi, Globe, Monitor, Laptop, Cpu, Database, Radio, Phone,
  
  // Construction & Building
  Building2, Building, Home, Factory, Warehouse, Store, Hammer, HardHat,
  
  // Mechanical & Tools
  Wrench, Tool: ToolIcon, Settings,
  
  // Temperature & Climate
  Snowflake, Thermometer, Wind, Flame, Sun, Cloud, CloudRain, Droplets, Moon,
  
  // Vehicles & Transport
  Car, Truck, Anchor, Navigation, Compass, Map, Route, Bus, Bike,
  
  // Wood & Materials
  TreePine, Box, Boxes, Package,
  
  // Printing & Media
  Printer, Image, Video, Film, Clapperboard, Camera, Aperture, Music,
  Headphones, Mic, Volume2, Tv, Megaphone, Newspaper, Type, ScrollText,
  PanelTop, Frame, RectangleHorizontal, Scan, PenLine,
  
  // Fashion & Textiles
  Shirt, Scissors,
  
  // Food & Agriculture
  UtensilsCrossed, Wheat, Coffee, Cookie, Pizza, Cake, Beef, GlassWater,
  
  // Beauty & Personal Care
  Sparkles, Gem,
  
  // Education & Training
  GraduationCap, BookOpen, BookMarked, Library,
  
  // Security
  Shield, ShieldCheck, ShieldAlert, Lock, Unlock, Key,
  
  // Health & Medical
  Heart, HeartPulse, FlaskConical, Activity, Hospital, Pill,
  
  // People & Users
  Users, User, UserCheck, UserPlus, IdCard,
  
  // Design & Creative
  Palette, PenTool, Layers, Shapes, Sticker,
  
  // Awards & Recognition
  Award, Medal, Trophy, Star,
  
  // Documents & Files
  FileText, Folder, FolderOpen, File, Clipboard, ClipboardList, FileHeart,
  Receipt, Barcode,
  
  // Time & Calendar
  Calendar, CalendarCheck, CalendarDays, CalendarRange, Clock, Timer,
  
  // Finance
  DollarSign, CreditCard, Wallet, PiggyBank, TrendingUp, BarChart, PieChart,
  Banknote, Tag, ShoppingBag,
  
  // Navigation & Layout
  Search, Filter, SortAsc, SortDesc, List, Grid, Layout, Grid3X3, LayoutGrid,
  LayoutDashboard,
  
  // Communication
  MessageCircle, MessageSquare, Mail, Send, Share, Link, ExternalLink,
  
  // Media Controls
  Play, Pause, StopCircle, SkipBack, SkipForward,
  
  // Interface
  Menu, MoreHorizontal, MoreVertical, HelpCircle, Info,
  
  // Actions
  Check, CheckCircle, X, XCircle, Plus, Minus, RefreshCw, RotateCw,
  Trash2, Edit, Copy, Paste: ClipboardPaste, Save, Download, Upload, Import,
  
  // Arrows
  ArrowUp, ArrowDown, ArrowLeft, ArrowRight, ChevronUp, ChevronDown,
  
  // Sizing & View
  Minimize2, Maximize2, ZoomIn, ZoomOut, Move, Grab, Expand, Eye,
  
  // Alerts
  AlertTriangle, AlertCircle,
  
  // Status & Misc
  Loader2, Gauge, ToggleLeft, ToggleRight, Locate, Target, MapPin,
  Flag, Gift, PartyPopper, Lightbulb, Leaf, Circle, CircleDot, Square,
  
  // Default fallback
  Briefcase,
};

// Get icon component by name with fallback
export const getIconByName = (name: string): LucideIcon => {
  return iconMap[name] || iconMap.Briefcase;
};

// Get all available icon names
export const getAvailableIconNames = (): string[] => {
  return Object.keys(iconMap);
};