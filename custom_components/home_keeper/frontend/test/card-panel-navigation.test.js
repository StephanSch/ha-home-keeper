import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { HomeKeeperCard } from '../src/card.ts';

// A page that the card opens in the panel records the dashboard below it in the
// history entry (`hkDepth`, `hkBelow`). The panel then treats its Back button as a
// pop to that dashboard, as the browser Back does. Without the record, the panel
// reads the entry as a deep link and Back goes to the task list.
beforeAll(() => {
  for (const tag of ['ha-card', 'ha-icon-button', 'ha-assist-chip', 'ha-alert', 'ha-spinner', 'ha-icon']) {
    if (!customElements.get(tag)) customElements.define(tag, class extends HTMLElement {});
  }
  if (!customElements.get('home-keeper-card')) {
    customElements.define('home-keeper-card', HomeKeeperCard);
  }
});

afterEach(() => {
  document.body.innerHTML = '';
  history.replaceState(null, '', '/');
});

async function waitFor(fn, timeout = 2000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (fn()) return true;
    await new Promise((r) => setTimeout(r, 20));
  }
  return false;
}

function mount({ row, assets = [] }) {
  const card = document.createElement('home-keeper-card');
  card.setConfig({ type: 'custom:home-keeper-card' });
  document.body.appendChild(card);
  card.hass = {
    language: 'en',
    user: { is_admin: true },
    devices: { dev1: { id: 'dev1', name: 'Dishwasher' } },
    areas: {},
    callWS: async (msg) => {
      if (msg.type === 'home_keeper/get_assets') return { assets };
      return { tasks: [row] };
    },
  };
  return card;
}

const task = {
  id: 't1',
  name: 'Clean filter',
  recurrence_type: 'floating',
  interval: 1,
  unit: 'months',
  next_due: new Date(Date.now() + 86_400_000).toISOString(),
  completions: [],
  device_id: 'dev1',
};

describe('card navigation into the panel', () => {
  it('records the dashboard below an appliance page that a device chip opens', async () => {
    history.replaceState(null, '', '/tablet-dashboard/haushalt');
    const card = mount({ row: task, assets: [{ id: 'a1', name: 'Dishwasher', device_id: 'dev1' }] });
    await waitFor(() => card.shadowRoot?.querySelector('.hk-device-chip'));
    card.shadowRoot.querySelector('.hk-device-chip').click();
    expect(location.pathname).toBe('/home-keeper/appliances/a1');
    expect(history.state).toEqual({ hkDepth: 1, hkBelow: '/tablet-dashboard/haushalt' });
  });

  it('leaves a Home Assistant device page without a panel history entry', async () => {
    history.replaceState({ hkDepth: 4, hkBelow: '/home-keeper/tasks' }, '', '/tablet-dashboard/haushalt');
    const card = mount({ row: task });
    await waitFor(() => card.shadowRoot?.querySelector('.hk-device-chip'));
    card.shadowRoot.querySelector('.hk-device-chip').click();
    expect(location.pathname).toBe('/config/devices/device/dev1');
    expect(history.state).toBeNull();
  });

  it('records the dashboard below a task page for a task that needs completion details', async () => {
    history.replaceState(null, '', '/lovelace/0');
    const card = mount({ row: { ...task, device_id: null, completion_detail: 'required' } });
    await waitFor(() => card.shadowRoot?.querySelector('.hk-done'));
    card.shadowRoot.querySelector('.hk-done').click();
    expect(location.pathname).toBe('/home-keeper/tasks/t1');
    expect(history.state).toEqual({ hkDepth: 1, hkBelow: '/lovelace/0' });
  });
});
