import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';

export default function OrderStorefront({ token, user, onNotify, onOrderPlaced }) {
  const [pizzas, setPizzas] = useState([]);
  const [options, setOptions] = useState({ bases: [], sauces: [], cheeses: [], veggies: [] });
  const [selectedBase, setSelectedBase] = useState('');
  const [selectedSauce, setSelectedSauce] = useState('');
  const [selectedCheese, setSelectedCheese] = useState('');
  const [selectedVeggies, setSelectedVeggies] = useState([]);
  const [cart, setCart] = useState([]);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [pendingOrder, setPendingOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [pizzaRes, optRes] = await Promise.all([
          apiRequest('/catalog/pizzas'),
          apiRequest('/catalog/builder-options'),
        ]);
        setPizzas(pizzaRes.pizzas || []);
        setOptions(optRes);
        if (optRes.bases?.[0]) setSelectedBase(optRes.bases[0].name);
        if (optRes.sauces?.[0]) setSelectedSauce(optRes.sauces[0].name);
        if (optRes.cheeses?.[0]) setSelectedCheese(optRes.cheeses[0].name);
      } catch (err) {
        onNotify(err.message, true);
      }
    }
    loadData();
  }, []);

  function addPresetPizza(pizza) {
    setCart((prev) => [
      ...prev,
      {
        itemType: 'preset',
        title: pizza.name,
        pizzaId: pizza._id,
        config: {
          base: pizza.baseName,
          sauce: pizza.sauceName,
          cheese: pizza.cheeseName,
          veggies: pizza.veggies || [],
        },
        quantity: 1,
        unitPrice: pizza.basePrice,
      },
    ]);
    onNotify(`Added ${pizza.name} to order summary`);
  }

  function toggleVeggie(name) {
    setSelectedVeggies((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  }

  function computeCustomPrice() {
    const baseObj = options.bases.find((b) => b.name === selectedBase);
    const sauceObj = options.sauces.find((s) => s.name === selectedSauce);
    const cheeseObj = options.cheeses.find((c) => c.name === selectedCheese);
    const veggieSum = selectedVeggies.reduce((acc, vName) => {
      const found = options.veggies.find((v) => v.name === vName);
      return acc + (found ? found.price : 25);
    }, 0);
    return (baseObj?.price || 120) + (sauceObj?.price || 35) + (cheeseObj?.price || 65) + veggieSum;
  }

  function addCustomPizza(e) {
    e.preventDefault();
    if (!selectedBase || !selectedSauce || !selectedCheese) {
      onNotify('Please select a base, sauce, and cheese', true);
      return;
    }

    const price = computeCustomPrice();
    setCart((prev) => [
      ...prev,
      {
        itemType: 'custom',
        title: `Custom Pizza (${selectedBase})`,
        pizzaId: null,
        config: {
          base: selectedBase,
          sauce: selectedSauce,
          cheese: selectedCheese,
          veggies: selectedVeggies,
        },
        quantity: 1,
        unitPrice: price,
      },
    ]);
    onNotify('Custom pizza added to order summary');
  }

  const cartTotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  async function createOrderForCheckout() {
    if (!token) {
      onNotify('Please sign in first to place an order', true);
      return;
    }
    if (cart.length === 0) {
      onNotify('Your order summary is empty', true);
      return;
    }
    if (!deliveryAddress.trim()) {
      onNotify('Please enter a delivery address', true);
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/orders', {
        method: 'POST',
        token,
        body: { items: cart, deliveryAddress },
      });
      setPendingOrder(data);
      onNotify('Order created. Complete test payment confirmation below.');
    } catch (err) {
      onNotify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmTestPayment() {
    if (!pendingOrder?.order?._id) return;
    setSubmitting(true);
    try {
      const res = await apiRequest(`/orders/${pendingOrder.order._id}/verify-payment`, {
        method: 'POST',
        token,
        body: { simulateSuccess: true },
      });
      setCart([]);
      setPendingOrder(null);
      onNotify(res.message || 'Payment confirmed');
      if (onOrderPlaced) onOrderPlaced();
    } catch (err) {
      onNotify(err.message, true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <h2>Signature Pizzas</h2>
      <div className="grid-3" style={{ marginBottom: 28 }}>
        {pizzas.map((pizza) => (
          <div className="card" key={pizza._id}>
            <h3>{pizza.name}</h3>
            <p className="muted">{pizza.description}</p>
            <p className="muted">{pizza.baseName} · {pizza.sauceName} · {pizza.cheeseName}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
              <strong>₹{pizza.basePrice}</strong>
              <button className="primary" onClick={() => addPresetPizza(pizza)}>Add to Order</button>
            </div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <form className="card" onSubmit={addCustomPizza}>
          <h3>Custom Pizza Builder</h3>

          <div className="field">
            <label>1. Crust Base</label>
            <select value={selectedBase} onChange={(e) => setSelectedBase(e.target.value)}>
              {options.bases.map((b) => (
                <option key={b._id} value={b.name}>{b.name} (₹{b.price})</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>2. Sauce</label>
            <select value={selectedSauce} onChange={(e) => setSelectedSauce(e.target.value)}>
              {options.sauces.map((s) => (
                <option key={s._id} value={s.name}>{s.name} (₹{s.price})</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>3. Cheese</label>
            <select value={selectedCheese} onChange={(e) => setSelectedCheese(e.target.value)}>
              {options.cheeses.map((c) => (
                <option key={c._id} value={c.name}>{c.name} (₹{c.price})</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>4. Vegetables (Multiple Select)</label>
            <div className="option-list">
              {options.veggies.map((v) => (
                <label className="chip" key={v._id}>
                  <input
                    type="checkbox"
                    checked={selectedVeggies.includes(v.name)}
                    onChange={() => toggleVeggie(v.name)}
                  />
                  {v.name} (+₹{v.price})
                </label>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
            <strong>Builder Price: ₹{computeCustomPrice()}</strong>
            <button type="submit" className="primary">Add Custom Pizza</button>
          </div>
        </form>

        <div className="card">
          <h3>Order Summary & Checkout</h3>
          {cart.length === 0 ? (
            <p className="muted">No items selected yet.</p>
          ) : (
            <div>
              {cart.map((item, idx) => (
                <div
                  key={idx}
                  style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}
                >
                  <div>
                    <div><strong>{item.title}</strong></div>
                    {item.itemType === 'custom' && (
                      <div className="muted">
                        {item.config.base}, {item.config.sauce}, {item.config.cheese}
                        {item.config.veggies.length ? `, ${item.config.veggies.join(', ')}` : ''}
                      </div>
                    )}
                  </div>
                  <div>₹{item.unitPrice * item.quantity}</div>
                </div>
              ))}

              <div className="field" style={{ marginTop: 14 }}>
                <label>Delivery Address</label>
                <textarea
                  rows={2}
                  placeholder="Street, landmark, city, pincode"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                <strong>Total: ₹{cartTotal}</strong>
                <button className="primary" onClick={createOrderForCheckout} disabled={submitting}>
                  {submitting ? 'Processing...' : 'Proceed to Test Checkout'}
                </button>
              </div>
            </div>
          )}

          {pendingOrder?.order && (
            <div style={{ marginTop: 18, padding: 12, border: '1px solid var(--border)', borderRadius: 6 }}>
              <div><strong>Order Created:</strong> #{pendingOrder.order._id.slice(-6)}</div>
              <div className="muted">Amount: ₹{pendingOrder.order.totalAmount} · Mode: {pendingOrder.order.paymentMode}</div>
              <button className="primary" style={{ marginTop: 10 }} onClick={confirmTestPayment} disabled={submitting}>
                Simulate Payment Success
              </button>
            </div>
          )}

          {!user && (
            <p className="muted" style={{ marginTop: 12 }}>
              Note: You must be signed in before creating an order.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
