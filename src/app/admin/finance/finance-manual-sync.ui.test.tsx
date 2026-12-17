import { render, screen } from '@testing-library/react'
import { flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { describe, expect, it } from 'vitest'
import { buildFinanceManualSyncActions } from '@/app/admin/finance/finance-manual-sync'
import { ActionColumn } from '@/dev/columns'

/**
 * Renders one ActionColumn cell in horizontal layout so the menu labels
 * are visible without opening the dropdown.
 */
function ActionCellPreview({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const row = { id: 11 }
  const columns = [
    ActionColumn({
      layout: 'horizontal',
      ActionsHandlerMapping: [
        { label: 'Preview', onSelect: () => undefined },
        ...buildFinanceManualSyncActions(isSuperAdmin, () => undefined),
      ],
    }),
  ]
  const table = useReactTable({
    data: [row],
    columns,
    getCoreRowModel: getCoreRowModel(),
  })
  const cell = table.getRowModel().rows[0]?.getVisibleCells()[0]
  if (!cell) {
    return null
  }
  return <>{flexRender(cell.column.columnDef.cell, cell.getContext())}</>
}

describe('Sync with Finance action visibility', () => {
  it('super admin sees the Sync with Finance action', () => {
    render(<ActionCellPreview isSuperAdmin />)
    expect(screen.getByRole('button', { name: 'Preview' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Sync with Finance' }),
    ).toBeInTheDocument()
  })

  it('non super admin does not see the Sync with Finance action', () => {
    render(<ActionCellPreview isSuperAdmin={false} />)
    expect(screen.getByRole('button', { name: 'Preview' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Sync with Finance' }),
    ).not.toBeInTheDocument()
  })
})
