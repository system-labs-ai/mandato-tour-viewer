import { describe, it, expectTypeOf } from 'vitest';
import type { TourProject, TourAgent, TourProperty } from '@/lib/tour/types';

describe('TourAgent', () => {
  it('has required name and phone', () => {
    expectTypeOf<TourAgent>().toHaveProperty('name');
    expectTypeOf<TourAgent>().toHaveProperty('phone');
  });

  it('has optional photoUrl', () => {
    const agent: TourAgent = { name: 'Test', phone: '+27821234567' };
    expectTypeOf(agent).toMatchTypeOf<TourAgent>();
  });
});

describe('TourProperty', () => {
  it('all fields are optional', () => {
    const prop: TourProperty = {};
    expectTypeOf(prop).toMatchTypeOf<TourProperty>();
  });

  it('accepts all fields', () => {
    const prop: TourProperty = { price: 'R 4 200 000', beds: 3, baths: 2, sqm: 145 };
    expectTypeOf(prop).toMatchTypeOf<TourProperty>();
  });
});

describe('TourAgent required fields', () => {
  it('rejects missing name', () => {
    // @ts-expect-error — name is required
    const _agent: TourAgent = { phone: '+27821234567' };
  });

  it('rejects missing phone', () => {
    // @ts-expect-error — phone is required
    const _agent: TourAgent = { name: 'Sara' };
  });
});

describe('TourProject extended fields', () => {
  it('accepts agent field', () => {
    const project: TourProject = {
      id: 'test',
      name: 'Test',
      nodesUrl: '/data/test/nodes.json',
      agent: { name: 'Sara', phone: '+27821234567' },
    };
    expectTypeOf(project).toMatchTypeOf<TourProject>();
  });

  it('accepts property field', () => {
    const project: TourProject = {
      id: 'test',
      name: 'Test',
      nodesUrl: '/data/test/nodes.json',
      property: { price: 'R 4 200 000', beds: 3 },
    };
    expectTypeOf(project).toMatchTypeOf<TourProject>();
  });
});
