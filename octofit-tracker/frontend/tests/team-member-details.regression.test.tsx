import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Teams member details regression', () => {
  it('renders member names without exposing IDs', async () => {
    const memberId = '6b126bce4e92476f62cc9ff7';
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      teams: [{
        name: 'Octocats',
        members: [memberId],
        memberDetails: [{ id: memberId, name: 'Mona' }],
      }],
    }), { status: 200 })));

    render(<MemoryRouter initialEntries={['/teams']}><App /></MemoryRouter>);

    await waitFor(() => expect(screen.getByText(/Octocats.*Mona/)).toBeInTheDocument());
    expect(screen.queryByText(new RegExp(memberId))).not.toBeInTheDocument();
  });
});
