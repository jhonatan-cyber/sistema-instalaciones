import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { QuoteRequestDetailDialog } from "./quote-request-detail-dialog";
import type { QuoteRequestRecord } from "./quote-requests-model";

vi.mock("@/components/ui/modal-layout", () => ({
  ModalLayout: ({
    open,
    title,
    actions,
    children,
  }: {
    open: boolean;
    title: string;
    actions: Array<{ label: string; onClick: () => void }>;
    children: ReactNode;
  }) =>
    open ? (
      <section role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {actions.map((action) => (
          <button
            key={action.label}
            data-action={action.label}
            type="button"
            onClick={action.onClick}
          >
            {action.label}
          </button>
        ))}
        {children}
      </section>
    ) : null,
}));

const request = {
  id: "request-1",
  code: "WEB-0001",
  customerName: "Ada Lovelace",
  customerEmail: "ada@example.com",
  customerPhone: "555-0100",
  customerAddress: "Main Street 1",
  company: "Analytical Engines",
  projectType: "industrial",
  installationRequired: true,
  notes: "Confirmar horario",
  quotationId: "quote-1",
  status: "new",
  statusNotes: "",
  processedAt: null,
  processedBy: null,
  createdAt: new Date("2026-12-01T10:00:00.000Z"),
  items: [
    {
      id: "request-item-1",
      productName: "Cámara HD",
      productCode: "CAM-1",
      quantity: 2,
      unitPrice: 100,
      subtotal: 200,
      notes: "Exterior",
    },
  ],
} as unknown as QuoteRequestRecord;

describe("QuoteRequestDetailDialog", () => {
  it("renders the request snapshot and delegates edit/PDF/status actions", () => {
    const callbacks = {
      onClose: vi.fn(),
      onCreateQuotation: vi.fn(),
      onOpenLinkedQuotation: vi.fn(),
      onSaveStatus: vi.fn(),
      onStatusChange: vi.fn(),
      onStatusNotesChange: vi.fn(),
    };

    render(
      <QuoteRequestDetailDialog
        canEdit
        isLoadingQuotation={false}
        isSaving={false}
        request={request}
        statusDraft="new"
        statusNotesDraft=""
        {...callbacks}
      />,
    );

    expect(
      screen.getByRole("dialog", { name: "Solicitud WEB-0001" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("Cámara HD")).toBeInTheDocument();
    expect(screen.getByText("Exterior")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Ver cotización / PDF" }),
    );
    fireEvent.click(
      document.querySelector<HTMLButtonElement>(
        '[data-action="Generar cotización"]',
      )!,
    );
    fireEvent.click(
      document.querySelector<HTMLButtonElement>(
        '[data-action="Guardar estado"]',
      )!,
    );
    fireEvent.click(
      document.querySelector<HTMLButtonElement>('[data-action="Cerrar"]')!,
    );

    expect(callbacks.onOpenLinkedQuotation).toHaveBeenCalledOnce();
    expect(callbacks.onCreateQuotation).toHaveBeenCalledOnce();
    expect(callbacks.onSaveStatus).toHaveBeenCalledOnce();
    expect(callbacks.onClose).toHaveBeenCalledOnce();
  });
});
