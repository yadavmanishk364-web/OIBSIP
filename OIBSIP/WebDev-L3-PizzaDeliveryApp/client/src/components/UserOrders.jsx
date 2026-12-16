import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';

export default function UserOrders({ token, onNotify }) {
  const [orders, setOrders] = useState([]);

  async function loadMyOrders() {
    if (!token) return;
    try {
      const data = await apiRequest('/orders/my', { token });
      setOrders(data.orders || []);
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  useEffect(() => {
    loadMyOrders();
    const timer = setInterval(loadMyOrders, 8000);
    return () => clearInterval(timer);
  }, [token]);

  if (!token) {
    return <div className="card">Please sign in to view your order history and live status.</div>;
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ margin: 0 }}>My Orders (Live Status Poll)</h3>
        <button onClick={loadMyOrders}>Refresh Now</button>
      </div>

      {orders.length === 0 ? (
        <p className="muted">You have not placed any orders yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Items</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((ord) => (
              <tr key={ord._id}>
                <td>#{ord._id.slice(-6)}</td>
                <td>{ord.items.map((i) => `${i.title} (x${i.quantity})`).join(', ')}</td>
                <td>₹{ord.totalAmount}</td>
                <td>{ord.paymentStatus}</td>
                <td><span className="pill ok">{ord.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
