import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { HomeKeeperCard, HomeKeeperCardEditor } from '../src/card.ts';
import { normalizeCardConfig } from '../src/card-filter.ts';

// Open task on tap: with the option on, a tap on a task row opens the task page in
// the panel. The task name is a link, so the keyboard and a screen reader reach the
// same page. A button, a chip or a link inside the row keeps its own action, and
// the option is off by default.
beforeAll(() => {
  for (const tag of [
    'ha-card',
    'ha-form',
    'ha-button',
    'ha-icon-button',
    'ha-assist-chip',
    'ha-alert',
    'ha-spinner',
    'ha-icon',
  ]) {
    if (!customElements.get(tag)) customElements.define(tag, class extends HTMLElement {});
  }
  if (!customElements.get('home-keeper-card')) {
    customElements.define('home-keeper-card', HomeKeeperCard);
  }
  if (!customElements.get('home-keeper-card-editor')) {
    customElements.define('home-keeper-card-editor', HomeKeeperCardEditor);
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

const task = {
  id: 't1',
  name: 'Clean filter',
  recurrence_type: 'floating',
  interval: 1,
  unit: 'months',
  next_due: new Date(Date.now() + 86_400_000).toISOString(),
  completions: [],
  device_id: 'dev1',
  notes: 'A note',
};

function mount({ row = task, assets = [], config = {} } = {}) {
  const card = document.createElement('home-keeper-card');
  card.setConfig({ type: 'custom:home-keeper-card', ...config });
  document.body.appendChild(card);
  const calls = [];
  card.hass = {
    language: 'en',
    user: { is_admin: true },
    devices: { dev1: { id: 'dev1', name: 'Dishwasher' } },
    areas: {},
    callWS: async (msg) => {
      calls.push(msg);
      if (msg.type === 'home_keeper/get_assets') return { assets };
      return { tasks: [row] };
    },
  };
  return { card, calls };
}

describe('Open task on tap', () => {
  it('keeps the row inert by default', async () => {
    const { card } = mount();
    await waitFor(() => card.shadowRoot?.querySelector('.hk-meta'));
    expect(card.shadowRoot.querySelector('.hk-name-link')).toBeNull();
    card.shadowRoot.querySelector('.hk-meta').click();
    expect(location.pathname).toBe('/');
  });

  it('opens the task page from the task name link', async () => {
    history.replaceState(null, '', '/tablet-dashboard/haushalt');
    const { card } = mount({ config: { open_task_on_tap: true } });
    await waitFor(() => card.shadowRoot?.querySelector('.hk-name-link'));
    const link = card.shadowRoot.querySelector('.hk-name-link');
    expect(link.getAttribute('href')).toBe('/home-keeper/tasks/t1');
    expect(link.textContent).toBe('Clean filter');
    link.click();
    expect(location.pathname).toBe('/home-keeper/tasks/t1');
    expect(history.state).toEqual({ hkDepth: 1, hkBelow: '/tablet-dashboard/haushalt' });
  });

  it('opens the task page from the row body', async () => {
    history.replaceState(null, '', '/lovelace/0');
    const { card } = mount({ config: { open_task_on_tap: true } });
    await waitFor(() => card.shadowRoot?.querySelector('.hk-meta'));
    card.shadowRoot.querySelector('.hk-meta').click();
    expect(location.pathname).toBe('/home-keeper/tasks/t1');
    expect(history.state).toEqual({ hkDepth: 1, hkBelow: '/lovelace/0' });
  });

  it('keeps Done and the device chip at their own action', async () => {
    const { card, calls } = mount({
      config: { open_task_on_tap: true },
      assets: [{ id: 'a1', name: 'Dishwasher', device_id: 'dev1' }],
    });
    await waitFor(() => card.shadowRoot?.querySelector('.hk-done'));
    card.shadowRoot.querySelector('.hk-done').click();
    expect(location.pathname).toBe('/');
    expect(calls.some((m) => m.type === 'home_keeper/complete_task')).toBe(true);

    card.shadowRoot.querySelector('.hk-device-chip').click();
    expect(location.pathname).toBe('/home-keeper/appliances/a1');
  });

  it('does not open the task page on a modified click', async () => {
    const { card } = mount({ config: { open_task_on_tap: true } });
    await waitFor(() => card.shadowRoot?.querySelector('.hk-name-link'));
    const link = card.shadowRoot.querySelector('.hk-name-link');
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }));
    expect(location.pathname).toBe('/');
  });

  it('checks the option is true or false in the card config', () => {
    expect(normalizeCardConfig({ type: 'custom:home-keeper-card', open_task_on_tap: true }).open_task_on_tap).toBe(
      true,
    );
    expect(normalizeCardConfig({ type: 'custom:home-keeper-card' }).open_task_on_tap).toBeUndefined();
    expect(() =>
      normalizeCardConfig({ type: 'custom:home-keeper-card', open_task_on_tap: 'yes' }),
    ).toThrow('Home Keeper card: open_task_on_tap must be true or false');
  });

  it('offers the option in the card editor', () => {
    const ed = document.createElement('home-keeper-card-editor');
    ed.setConfig({ type: 'custom:home-keeper-card' });
    document.body.appendChild(ed);
    const form = ed.shadowRoot.querySelector('ha-form');
    const fields = form.schema.flatMap((f) => (f.schema ? f.schema : [f]));
    const field = fields.find((f) => f.name === 'open_task_on_tap');
    expect(field, 'the editor should offer Open task on tap').toBeTruthy();
    expect(form.computeLabel({ name: 'open_task_on_tap' })).toBe('Open task on tap');
  });
});
