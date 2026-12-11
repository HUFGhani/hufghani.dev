import { render, screen } from '@testing-library/svelte';
import { describe, expect, test } from 'vitest';
import Logo from './Logo.svelte';

describe('<Logo/>', () => {
	test('renders the full name without middle initials', () => {
		render(Logo);
		expect(screen.getByText('Hamza Ghani')).toBeInTheDocument();
		expect(screen.getByLabelText('Hamza Ghani')).toBeInTheDocument();
	});
});
