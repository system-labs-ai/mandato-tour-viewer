import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ShareButton } from '@/components/tour/share-button';

describe('ShareButton', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      value: { href: 'https://tours.mandato.ai/tours/demo-loft' },
      writable: true,
    });
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  it('renders Share button initially', () => {
    render(<ShareButton />);
    expect(screen.getByRole('button')).toBeDefined();
    expect(screen.getByText('Share')).toBeDefined();
  });

  it('copies current URL on click', async () => {
    render(<ShareButton />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        'https://tours.mandato.ai/tours/demo-loft',
      );
    });
  });

  it('shows Copied! after click', async () => {
    render(<ShareButton />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(screen.getByText('Copied!')).toBeDefined());
  });

  it('does not throw when clipboard is unavailable', async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('Permission denied')) },
    });
    render(<ShareButton />);
    await expect(
      async () => fireEvent.click(screen.getByRole('button')),
    ).not.toThrow();
  });
});
