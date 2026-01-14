import React, { useState } from 'react';
import { Plus, Trash2, Send } from 'lucide-react';

const RequisitionForm = () => {
  const [items, setItems] = useState([{ itemName: '', quantity: 1 }]);
  const [reason, setReason] = useState('');

  const addItem = () => {
    setItems([...items, { itemName: '', quantity: 1 }]);
  };

  const removeItem = (index) => {
    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);
  };
  

  const handleItemChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log("Submitting Requisition:", { items, reason });
    alert("Requisition submitted locally! Ready for backend connection.");
  };

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: 'auto', border: '1px solid #ddd', borderRadius: '8px' }}>
      <h2>Store Requisition Form</h2>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '15px' }}>
          <label>Reason for Request:</label>
          <textarea 
            style={{ width: '100%', display: 'block', marginTop: '5px' }}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
          />
        </div>

        <h3>Items Requested</h3>
        {items.map((item, index) => (
          <div key={index} style={{ display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'center' }}>
            <input 
              placeholder="Item Name"
              value={item.itemName}
              onChange={(e) => handleItemChange(index, 'itemName', e.target.value)}
              required
            />
            <input 
              type="number"
              min="1"
              style={{ width: '60px' }}
              value={item.quantity}
              onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
              required
            />
            {items.length > 1 && (
              <button type="button" onClick={() => removeItem(index)} style={{ color: 'red' }}>
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}

        <button type="button" onClick={addItem} style={{ marginRight: '10px' }}>
          <Plus size={16} /> Add Item
        </button>
        <button type="submit" style={{ backgroundColor: '#007bff', color: 'white' }}>
          <Send size={16} /> Submit Requisition
        </button>
      </form>
    </div>
  );
};

export default RequisitionForm;  