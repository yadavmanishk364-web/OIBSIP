import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';

const STATUS_OPTIONS = ['Order Received', 'In Kitchen', 'Sent to Delivery', 'Delivered'];

export default function AdminDashboard({ token, onNotify }) {
  const [inventory, setInventory] = useState([]);
  const [defaultThreshold, setDefaultThreshold] = useState(20);
  const [orders, setOrders] = useState([]);
  const [qtyEdits, setQtyEdits] = useState({});

  async function loadAdminData() {
    if (!token) return;
    try {
      const [invRes, ordRes] = await Promise.all([
        apiRequest('/admin/inventory', { token }),
        apiRequest('/admin/orders', { token }),
      ]);
      setInventory(invRes.items || []);
      setDefaultThreshold(invRes.defaultThreshold || 20);
      setOrders(ordRes.orders || []);

      const initialMap = {};
      (invRes.items || []).forEach((item) => {
        initialMap[item._id] = item.quantity;
      });
      setQtyEdits(initialMap);
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  useEffect(() => {
    loadAdminData();
  }, [token]);

  async function saveStock(id) {
    try {
      await apiRequest(`/admin/inventory/${id}`, {
        method: 'PATCH',
        token,
        body: { quantity: Number(qtyEdits[id]) },
      });
      onNotify('Inventory stock updated');
      loadAdminData();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  async function updateOrderStatus(orderId, status) {
    try {
      await apiRequest(`/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      onNotify(`Order status updated to "${status}"`);
      loadAdminData();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  async function triggerAlertCheck() {
    try {
      const res = await apiRequest('/admin/inventory/check-alerts', {
        method: 'POST',
        token,
      });
      onNotify(`Alert check ran: ${res.lowCount} item(s) below threshold`);
      loadAdminData();
    } catch (err) {
      onNotify(err.message, true);
    }
  }

  return (
    <div className="grid-2">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ margin: 0 }}>Inventory Stock</h3>
          <button onClick={triggerAlertCheck}>Run Low-Stock Check</button>
        </div>
        <p className="muted">Default alert threshold: {defaultThreshold} units</p>

        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Category</th>
              <th>Stock</th>
              <th>Save</th>
            </tr>
          </thead>
          <tbody>
            {inventory.map((item) => {
              const limit = typeof item.threshold === 'number' ? item.threshold : defaultThreshold;
              const isLow = item.quantity < limit;
              return (
                <tr key={item._id}>
                  <td>
                    {item.name}{' '}
                    <span className={`pill ${isLow ? 'low' : 'ok'}`}>
                      {isLow ? 'Low' : 'OK'}
                    </span>
                  </td>
                  <td>{item.category}</td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      style={{ width: 76 }}
                      value={qtyEdits[item._id] ?? item.quantity}
                      onChange={(e) => setQtyEdits({ ...qtyEdits, [item._id]: e.target.value })}
                    />
                  </td>
                  <td>
                    <button onClick={() => saveStock(item._id)}>Update</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Incoming Orders</h3>
        {orders.length === 0 ? (
          <p className="muted">No orders recorded yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((ord) => (
                <tr key={ord._id}>
                  <td>#{ord._id.slice(-6)}</td>
                  <td>{ord.customerName}</td>
                  <td>₹{ord.totalAmount}</td>
                  <td>
                    <select
                      value={ord.status}
                      onChange={(e) => updateOrderStatus(ord._id, e.target.value)}
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
