import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import FileList from '../src/components/FileList.svelte';

describe('FileList', () => {
  const sampleFiles = ['src/components/Button.tsx', 'src/utils/helpers.ts'];

  describe('rendering', () => {
    it('displays all files', () => {
      const { getByDisplayValue } = render(FileList, { props: { files: sampleFiles } });

      expect(getByDisplayValue('src/components/Button.tsx')).toBeTruthy();
      expect(getByDisplayValue('src/utils/helpers.ts')).toBeTruthy();
    });

    it('shows file icons for each entry', () => {
      const { container } = render(FileList, { props: { files: sampleFiles } });

      const icons = container.querySelectorAll('span.text-gray-400');
      expect(icons).toHaveLength(2);
    });

    it('shows add button', () => {
      const { getByText } = render(FileList, { props: { files: [] } });

      expect(getByText('+ Add File')).toBeTruthy();
    });
  });

  describe('interactions', () => {
    it('calls onchange when adding a file', async () => {
      const onchange = vi.fn();
      const { getByText } = render(FileList, {
        props: { files: [...sampleFiles], onchange },
      });

      await fireEvent.click(getByText('+ Add File'));

      expect(onchange).toHaveBeenCalled();
    });

    it('calls onchange when removing a file', async () => {
      const onchange = vi.fn();
      const { getAllByTitle } = render(FileList, {
        props: { files: [...sampleFiles], onchange },
      });

      const removeButtons = getAllByTitle('Remove');
      await fireEvent.click(removeButtons[0]);

      expect(onchange).toHaveBeenCalled();
    });
  });
});
