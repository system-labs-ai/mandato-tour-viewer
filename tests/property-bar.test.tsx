import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PropertyBar } from '@/components/tour/property-bar';

describe('PropertyBar', () => {
  const property = { price: 'R 4 200 000', beds: 3, baths: 2, sqm: 145 };

  it('renders price', () => {
    render(<PropertyBar property={property} />);
    expect(screen.getByText('R 4 200 000')).toBeDefined();
  });

  it('renders beds', () => {
    render(<PropertyBar property={property} />);
    expect(screen.getByText('3')).toBeDefined();
  });

  it('renders baths', () => {
    render(<PropertyBar property={property} />);
    expect(screen.getByText('2')).toBeDefined();
  });

  it('renders sqm with m² suffix', () => {
    render(<PropertyBar property={property} />);
    expect(screen.getByText('145 m²')).toBeDefined();
  });

  it('omits undefined fields — sqm not shown when undefined', () => {
    render(<PropertyBar property={{ beds: 2 }} />);
    expect(screen.queryByText(/m²/)).toBeNull();
  });

  it('renders nothing when all fields undefined', () => {
    const { container } = render(<PropertyBar property={{}} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders only price when only price set', () => {
    render(<PropertyBar property={{ price: 'R 1 000 000' }} />);
    expect(screen.getByText('R 1 000 000')).toBeDefined();
    expect(screen.queryByText('Beds')).toBeNull();
  });
});
