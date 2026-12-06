export interface InstallationKitComponent {
  name: string;
  quantity: number;
  productId?: string;
}

export interface InstallationKit {
  id: string;
  name: string;
  description?: string;
  price: number;
  components: InstallationKitComponent[];
  features?: string[];
  warranty?: string;
  installationIncluded: boolean;
  status: "active" | "inactive" | "discontinued";
  createdAt: Date;
  updatedAt: Date;
}