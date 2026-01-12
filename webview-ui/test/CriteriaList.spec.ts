import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import CriteriaList from '../src/components/CriteriaList.svelte';

describe('CriteriaList', () => {
  const sampleCriteria = [
    { id: '1', text: 'First criterion', status: 'pending' as const, verification: 'manual' as const },
    { id: '2', text: 'Second criterion', status: 'complete' as const, verification: 'test' as const, testFile: 'test.spec.ts' },
  ];

  describe('rendering', () => {
    it('displays all criteria', () => {
      const { getByDisplayValue } = render(CriteriaList, { props: { criteria: sampleCriteria } });

      expect(getByDisplayValue('First criterion')).toBeTruthy();
      expect(getByDisplayValue('Second criterion')).toBeTruthy();
    });

    it('shows correct status icons', () => {
      const { container } = render(CriteriaList, { props: { criteria: sampleCriteria } });

      const buttons = container.querySelectorAll('button[title="Toggle status"]');
      expect(buttons[0].textContent).toBe('☐');
      expect(buttons[1].textContent).toBe('☑');
    });

    it('shows test file input for test verification type', () => {
      const { getByDisplayValue } = render(CriteriaList, { props: { criteria: sampleCriteria } });

      expect(getByDisplayValue('test.spec.ts')).toBeTruthy();
    });
  });

  describe('interactions', () => {
    it('calls onchange when adding a criterion', async () => {
      const onchange = vi.fn();
      const { getByText } = render(CriteriaList, {
        props: { criteria: [...sampleCriteria], onchange },
      });

      await fireEvent.click(getByText('+ Add Criterion'));

      expect(onchange).toHaveBeenCalled();
    });

    it('calls onchange when removing a criterion', async () => {
      const onchange = vi.fn();
      const { getAllByTitle } = render(CriteriaList, {
        props: { criteria: [...sampleCriteria], onchange },
      });

      const removeButtons = getAllByTitle('Remove');
      await fireEvent.click(removeButtons[0]);

      expect(onchange).toHaveBeenCalled();
    });
  });
});
