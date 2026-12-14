import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Field } from './Field.jsx';
import { ConfirmDialog } from './ConfirmDialog.jsx';

describe('Field', () => {
  it('links label and marks invalid with error text', () => {
    render(<Field label="Email" name="email" error="must not be blank" hint="We never share it" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    const err = screen.getByText('must not be blank');
    expect(input.getAttribute('aria-describedby')).toContain(err.id);
  });
  it('is valid without error and supports textarea', () => {
    render(<Field label="Description" name="description" as="textarea" />);
    const ta = screen.getByLabelText('Description');
    expect(ta.tagName).toBe('TEXTAREA');
    expect(ta).toHaveAttribute('aria-invalid', 'false');
  });
});

describe('ConfirmDialog', () => {
  it('focuses first button and Esc cancels', () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog open title="Delete trip?" message="This cannot be undone" onConfirm={() => {}} onCancel={onCancel} />);
    const dlg = screen.getByRole('dialog', { name: 'Delete trip?' });
    expect(dlg).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    fireEvent.keyDown(dlg, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalled();
  });
});
