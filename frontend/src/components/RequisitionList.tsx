import React, { useEffect, useState } from 'react';

type Requisition = {
  id: number;
  employee_name?: string;
  reason?: string;
  created_at?: string;
  status?: string;
  items?: { itemName: string; quantity: number }[];
};

export default function RequisitionList() {
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:4000/api/requisitions');
      if (!res.ok) throw new Error('Network response was not ok');
      const data = await res.json();
      setRequisitions(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const handleAction = async (id: number, action: 'approve' | 'reject') => {
    try {
      const res = await fetch(`http://localhost:4000/api/requisition/${id}/${action}`, { method: 'POST' });
      if (!res.ok) throw new Error('Action failed');
      await load();
    } catch (err: any) {
      alert('Failed: ' + (err.message || 'error'));
    }
  };

  if (loading) return <div style={{ padding: 16 }}>Loading requisitions...</div>;
  if (error) return <div style={{ padding: 16, color: 'red' }}>Error: {error}</div>;

  if (!requisitions.length) return <div style={{ padding: 16 }}>No requisitions found.</div>;

  return (
    <div style={{ padding: 16, maxWidth: 900, margin: '20px auto' }}>
      <h2>Submitted Requisitions</h2>
      {requisitions.map(r => (
        <div key={r.id} style={{ border: '1px solid #ddd', padding: 12, marginBottom: 12, borderRadius: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <strong>{r.employee_name || '—'}</strong>
              <div style={{ fontSize: 12, color: '#666' }}>{r.created_at ? new Date(r.created_at).toLocaleString() : ''}</div>
            </div>
            <div style={{ textTransform: 'capitalize' }}><strong>{r.status || 'pending'}</strong></div>
          </div>
          <div style={{ marginTop: 6 }}>{r.reason}</div>
          <ul style={{ marginTop: 8 }}>
            {Array.isArray(r.items) && r.items.map((it, i) => (
              <li key={i}>{it.itemName} — {it.quantity}</li>
            ))}
          </ul>
          <div style={{ marginTop: 8 }}>
            {(!r.status || r.status === 'pending') && (
              <>
                <button onClick={() => handleAction(r.id, 'approve')} style={{ marginRight: 8 }}>Approve</button>
                <button onClick={() => handleAction(r.id, 'reject')}>Reject</button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
