import { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Image as ImageIcon,
  ShoppingCart,
  Users,
  Ticket,
  Boxes,
  MessageSquare,
  Star,
  Settings,
  ClipboardList,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Bell,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/banners', label: 'Banners & CMS', icon: ImageIcon },
  { to: '/admin/coupons', label: 'Coupons', icon: Ticket },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/reviews', label: 'Reviews', icon: Star },
  { to: '/admin/messages', label: 'Messages', icon: MessageSquare },
  { to: '/admin/settings', label: 'Settings & Pages', icon: Settings },
  { to: '/admin/logs', label: 'Activity Log', icon: ClipboardList },
];

export function AdminLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newOrderCount, setNewOrderCount] = useState(0);

  // Realtime subscription for new COD orders
  useEffect(() => {
    const channel = supabase
      .channel('admin-new-orders')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          setNewOrderCount((c) => c + 1);
          const ord = payload.new as { order_number?: string; total_amount?: number };
          toast.info(`New COD Order: ${ord.order_number || ''}`, {
            description: `Amount: ₹${ord.total_amount || 0}`,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="min-h-screen bg-stone-50 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-stone-200 flex flex-col transition-transform lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-stone-200 flex items-center justify-between">
          <Link to="/admin" className="font-serif text-lg font-bold text-stone-900">
            Aarambh <span className="text-accent">Admin</span>
          </Link>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => {
                  setSidebarOpen(false);
                  if (item.to === '/admin/orders') setNewOrderCount(0);
                }}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-accent text-white'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.to === '/admin/orders' && newOrderCount > 0 && (
                  <span className="bg-amber-400 text-stone-900 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {newOrderCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-stone-200 space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 px-3.5 py-2 rounded-lg text-sm text-stone-600 hover:bg-stone-100"
          >
            <ExternalLink className="w-4 h-4" /> View Storefront
          </Link>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              navigate('/admin/login');
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-stone-200 px-4 sm:px-6 flex items-center justify-between no-print">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 -ml-2 text-stone-700"
          >
            <Menu className="w-6 h-6" />
          </button>

          <div className="hidden lg:block text-sm text-stone-500">
            Welcome back, <span className="font-semibold text-stone-900">{profile?.full_name || 'Admin'}</span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/admin/orders"
              onClick={() => setNewOrderCount(0)}
              className="relative p-2 text-stone-600 hover:text-accent"
              aria-label="Order notifications"
            >
              <Bell className="w-5 h-5" />
              {newOrderCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-600 rounded-full" />
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
