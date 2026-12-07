import { useEffect, useState, type ReactNode } from 'react';
import { getJson } from '../api/client.js';

type Props = {
  title: string;
  description: string;
  endpoint: string;
  responseKey: string;
  emptyText: string;
  renderItem: (item: Record<string, unknown>) => ReactNode;
};

export function CapabilityCard({
  title,
  description,
  endpoint,
  responseKey,
  emptyText,
  renderItem,
}: Props) {
  const [items, setItems] = useState<Record<string, unknown[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getJson<Record<string, unknown[]>>(endpoint)
      .then((data) => {
        if (active) setItems(data);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load data');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [endpoint]);

  const values = Array.isArray(items[responseKey]) ? items[responseKey] : [];

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {loading && <p role="status">Loading {title.toLowerCase()}...</p>}
        {!loading && error && <p role="alert">Unable to load {title.toLowerCase()}: {error}</p>}
        {!loading && !error && values.length === 0 && <p>{emptyText}</p>}
        {!loading && !error && values.length > 0 && (
          <div>
            {values.map((item, index) => (
              <div key={index}>{renderItem(item as Record<string, unknown>)}</div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
