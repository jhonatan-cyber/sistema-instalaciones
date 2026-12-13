import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield } from "lucide-react";

export function TwoFactorSetupDialog({
  onOpenChange,
  onVerificationCodeChange,
  onVerify,
  open,
  qrCodeUrl,
  twoFactorSecret,
  verificationCode,
}: {
  onOpenChange: (open: boolean) => void;
  onVerificationCodeChange: (value: string) => void;
  onVerify: () => void;
  open: boolean;
  qrCodeUrl: string;
  twoFactorSecret: string;
  verificationCode: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Configurar Autenticacion de Dos Factores
          </DialogTitle>
          <DialogDescription>
            Escanea el codigo QR con tu aplicacion de autenticacion (Google
            Authenticator, Authy, etc.)
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {qrCodeUrl && (
            <div className="flex justify-center">
              <Image
                src={qrCodeUrl}
                alt="Codigo QR 2FA"
                width={192}
                height={192}
                unoptimized
                className="w-48 h-48 border rounded-lg"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="verificationCode">Codigo de Verificacion</Label>
            <Input
              id="verificationCode"
              placeholder="000000"
              value={verificationCode}
              onChange={(event) => onVerificationCodeChange(event.target.value)}
              maxLength={6}
              className="text-center text-lg font-mono"
            />
          </div>

          {twoFactorSecret && (
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">
                O ingresa manualmente este codigo:
              </Label>
              <div className="p-2 bg-muted rounded text-xs font-mono break-all">
                {twoFactorSecret}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              onClick={onVerify}
              disabled={!verificationCode || verificationCode.length !== 6}
              className="flex-1"
            >
              Verificar y Activar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
