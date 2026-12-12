import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Package, ArrowRight } from 'lucide-react';
import { formatINR } from '../../lib/constants';
import { SEO } from '../../components/common/SEO';

export function OrderSuccessPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const state = location.state as {
    order_id?: string;
    total_amount?: number;
    estimated_delivery?: string;
  } | null;

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <SEO title={`Order ${orderNumber} Confirmed`} />
      <div className="max-w-lg w-full bg-white border border-stone-200/90 rounded-2xl p-8 text-center shadow-sm">
        <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
          Thank You for Your Order!
        </h1>
        <p className="text-sm text-stone-600 mt-2">
          Your Cash on Delivery order has been placed successfully.
        </p>

        <div className="mt-6 bg-[#FAF8F5] border border-stone-200 rounded-xl p-5 text-left space-y-2 text-sm tabular-nums">
          <div className="flex justify-between">
            <span className="text-stone-500">Order Number</span>
            <span className="font-bold text-stone-900">{orderNumber}</span>
          </div>
          {state?.total_amount !== undefined && (
            <div className="flex justify-between">
              <span className="text-stone-500">Amount Payable on Delivery</span>
              <span className="font-bold text-accent">{formatINR(state.total_amount)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-stone-500">Estimated Delivery</span>
            <span className="font-medium text-stone-900">
              {state?.estimated_delivery || '4-6 business days'}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <Link
            to="/account?tab=orders"
            className="flex-1 inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover text-white font-medium py-2.5 px-4 rounded-lg text-sm"
          >
            <Package className="w-4 h-4" /> Track Order
          </Link>
          <Link
            to="/shop"
            className="flex-1 inline-flex items-center justify-center gap-2 border border-stone-300 hover:bg-stone-50 text-stone-700 font-medium py-2.5 px-4 rounded-lg text-sm"
          >
            Continue Shopping <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
