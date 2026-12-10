import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ChevronDown, ChevronRight, CheckCircle2 } from "lucide-react";
import { ACTIONS } from "@/hooks/use-permissions-management";

interface PermissionsModuleItemProps {
  module: {
    id: string;
    name: string;
    description: string;
  };
  availableActions: string[];
  selectedPermissions: string[];
  isExpanded: boolean;
  onToggleExpansion: (moduleId: string) => void;
  onToggleModule: (moduleId: string) => void;
  onTogglePermission: (moduleId: string, actionId: string) => void;
}

export function PermissionsModuleItem({
  module,
  availableActions,
  selectedPermissions,
  isExpanded,
  onToggleExpansion,
  onToggleModule,
  onTogglePermission,
}: PermissionsModuleItemProps) {
  const modulePermissions = availableActions.map(
    (action) => `${module.id}:${action}`,
  );
  const selectedCount = modulePermissions.filter((p) =>
    selectedPermissions.includes(p),
  ).length;
  const allSelected = selectedCount === availableActions.length;

  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => onToggleExpansion(module.id)}
              className="flex-shrink-0 p-1 hover:bg-muted rounded transition-colors"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
            <Checkbox
              checked={allSelected}
              onCheckedChange={() => onToggleModule(module.id)}
            />
            <div className="min-w-0 flex-1">
              <Label className="text-sm font-medium cursor-pointer">
                {module.name}
              </Label>
              <p className="text-xs text-muted-foreground truncate">
                {module.description}
              </p>
            </div>
          </div>
          <div className="text-xs text-muted-foreground flex-shrink-0">
            {selectedCount}/{availableActions.length}
          </div>
        </div>

        {isExpanded && (
          <div className="mt-3 pt-3 border-t overflow-x-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:flex md:flex-wrap gap-1.5 sm:gap-2 min-w-0">
              {availableActions.map((actionId) => {
                const permission = `${module.id}:${actionId}`;
                const isChecked = selectedPermissions.includes(permission);
                const action = ACTIONS.find(a => a.id === actionId);
                
                return (
                  <button
                    key={actionId}
                    onClick={() => onTogglePermission(module.id, actionId)}
                    className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-1.5 rounded-md border text-[10px] sm:text-xs transition-all whitespace-nowrap ${
                      isChecked
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    {action && (
                      <>
                        <span className="truncate">{action.name}</span>
                        {isChecked && (
                          <CheckCircle2 className="h-3 w-3 flex-shrink-0" />
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
