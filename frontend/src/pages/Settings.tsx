import { useState } from 'react';
import { Card } from '../components/Card';

export function Settings() {
  const [email] = useState('user@example.com');
  const [riskTolerance, setRiskTolerance] = useState('Moderate');

  return (
    <>
      <h2 className="text-2xl font-bold mb-4">User Settings</h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 600px)', gap: '1.5rem' }}>
        <Card title="Profile Information">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label className="text-sm font-bold">Email Address</label>
              <input type="email" value={email} disabled style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'var(--text-secondary)' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label className="text-sm font-bold">Change Password</label>
              <input type="password" placeholder="New Password" style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'inherit' }} />
            </div>
            <button style={{ alignSelf: 'flex-start', padding: '0.75rem 1.5rem', backgroundColor: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 600 }}>Save Changes</button>
          </div>
        </Card>

        <Card title="AI Preferences">
          <p className="text-sm text-secondary mb-4">Help the AI Assistant understand your investment goals better.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label className="text-sm font-bold">Risk Tolerance</label>
              <select 
                value={riskTolerance}
                onChange={(e) => setRiskTolerance(e.target.value)}
                style={{ padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'inherit' }}
              >
                <option>Conservative (Low Risk)</option>
                <option>Moderate (Medium Risk)</option>
                <option>Aggressive (High Risk)</option>
              </select>
            </div>
            <button style={{ alignSelf: 'flex-start', padding: '0.75rem 1.5rem', backgroundColor: 'var(--success-color)', color: 'white', border: 'none', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 600 }}>Update Preferences</button>
          </div>
        </Card>
      </div>
    </>
  );
}
