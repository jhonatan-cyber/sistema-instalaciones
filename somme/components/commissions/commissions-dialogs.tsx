import { CommissionPaymentDialog } from "@/components/commissions/commission-payment-dialog";
import { CreateCommissionDialog } from "@/components/commissions/create-commission-dialog";
import type { Commission } from "@/lib/types";

interface CommissionsDialogsProps {
  paymentDialogOpen: boolean;
  onPaymentDialogOpenChange: (open: boolean) => void;
  selectedCommission: Commission | null;
  onPaymentSuccess: () => void;
  createDialogOpen: boolean;
  onCreateDialogOpenChange: (open: boolean) => void;
  onCreateSuccess: () => void;
}

export function CommissionsDialogs({
  paymentDialogOpen,
  onPaymentDialogOpenChange,
  selectedCommission,
  onPaymentSuccess,
  createDialogOpen,
  onCreateDialogOpenChange,
  onCreateSuccess,
}: CommissionsDialogsProps) {
  return (
    <>
      <CommissionPaymentDialog
        open={paymentDialogOpen}
        onOpenChange={onPaymentDialogOpenChange}
        commission={selectedCommission}
        onSuccess={onPaymentSuccess}
      />

      <CreateCommissionDialog
        open={createDialogOpen}
        onOpenChange={onCreateDialogOpenChange}
        onSuccess={onCreateSuccess}
      />
    </>
  );
}
