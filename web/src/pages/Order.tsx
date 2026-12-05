import { pickupSummary } from '@shared/pickup';
import type { SaleItem } from '@shared/types';
import { Link } from 'react-router';
import { cartSummary, useCart } from '../cart/cart';
import ProductPicker from '../components/ProductPicker';
import SaleCountdown from '../components/SaleCountdown';
import { Card, Loading, buttonClass } from '../components/ui';
import { api } from '../data';
import { useApiData } from '../data/hooks';
import ClosedNotice from '../components/ClosedNotice';
import { formatDateTime, formatPrice } from '../lib/format';

export default function Order() {
  const { data: sale, loading } = useApiData(() => api.getOpenSale(), []);
  const cart = useCart();

  if (loading) return <Loading />;

  if (!sale) return <Closed />;

  const lines = cart.saleId === sale.id ? cart.lines : [];
  const { count, total } = cartSummary(sale, lines);

  return (
    <div className="space-y-6 pb-28 pt-6">
      <Card className="space-y-2">
        <SaleCountdown closesAt={sale.closesAt} />
        <h1 className="font-display text-3xl">{sale.title}</h1>
        <p className="text-sm">
          הזמנות אחרונות עד <strong>{formatDateTime(sale.closesAt)}</strong>
          <br />
          איסוף עצמי: <strong>{pickupSummary(sale.pickupAt, sale.pickupText)}</strong>
          {sale.location && <> · {sale.location}</>}
        </p>
      </Card>

      <ProductPicker
        items={sale.items}
        sold={sale.sold}
        tabs
        linesFor={(pid) => (cart.saleId === sale.id ? cart.linesFor(pid) : [])}
        setLines={(pid, lines) => cart.setProductLines(sale.id, pid, lines)}
      />

      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-page/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
          <Link
            to="/checkout"
            className="mx-auto flex max-w-3xl items-center justify-between rounded-full bg-primary px-5 py-3.5 text-on-primary shadow-lg"
          >
            <span className="text-sm">
              {count} פריטים · <strong className="text-base">{formatPrice(total)}</strong>
            </span>
            <span className="font-semibold">להמשך ←</span>
          </Link>
        </div>
      )}
    </div>
  );
}

/** No open event: the closed message, then the catalog as a read-only menu if Lior turned it on. */
function Closed() {
  // One load, so the page doesn't flash the plain closed message before the menu arrives.
  const { data: products } = useApiData(
    async () => ((await api.getSettings()).showMenuWhenClosed ? api.listMenu() : []),
    [],
  );

  if (!products) return <Loading />;

  const items: SaleItem[] = products.map((p) => ({
    productId: p.id,
    name: p.name,
    description: p.description,
    imageUrl: p.imageUrl,
    category: p.category,
    price: p.basePrice,
    addons: p.addons,
    maxQty: null,
    sort: p.sort,
  }));

  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <ClosedNotice />
        <Link to="/" className={buttonClass('secondary', 'mt-6')}>
          חזרה לדף הבית
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 pt-6">
      <Card className="text-center">
        <ClosedNotice />
      </Card>
      <div className="space-y-1 text-center">
        <h2 className="font-display text-3xl">התפריט שלנו</h2>
        <p className="text-sm text-muted">המבחר והמחירים משתנים מאירוע לאירוע</p>
      </div>
      <ProductPicker items={items} tabs />
    </div>
  );
}
