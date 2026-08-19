import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAppStore, Product } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Edit, Trash2, Plus } from "lucide-react";

const Products = () => {
    const { products, addProduct, updateProduct, deleteProduct } = useAppStore();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);

    const [formData, setFormData] = useState({
        name: "",
        unitLabel: "",
        basePrice: ""
    });

    const resetForm = () => {
        setFormData({ name: "", unitLabel: "", basePrice: "" });
        setEditingProduct(null);
    };

    const handleOpenDialog = (product?: Product) => {
        if (product) {
            setEditingProduct(product);
            setFormData({
                name: product.name,
                unitLabel: product.unitLabel,
                basePrice: product.basePrice.toString()
            });
        } else {
            resetForm();
        }
        setIsDialogOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const price = Number(formData.basePrice);
        if (!formData.name || !formData.unitLabel || isNaN(price) || price <= 0) {
            // Simple validation
            return;
        }

        if (editingProduct) {
            updateProduct(editingProduct.id, {
                name: formData.name,
                unitLabel: formData.unitLabel,
                basePrice: price
            });
        } else {
            addProduct({
                id: `${Date.now()}`,
                name: formData.name,
                unitLabel: formData.unitLabel,
                basePrice: price
            });
        }
        setIsDialogOpen(false);
        resetForm();
    };

    return (
        <AppLayout>
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Produits</h1>
                        <p className="text-muted-foreground">Gérez votre catalogue de produits.</p>
                    </div>
                    <Button onClick={() => handleOpenDialog()}>
                        <Plus className="mr-2 h-4 w-4" /> Nouveau Produit
                    </Button>
                </div>

                <div className="rounded-xl border bg-card shadow-sm">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Nom du produit</TableHead>
                                <TableHead>Unité</TableHead>
                                <TableHead className="text-right">Prix de base</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {products.map(product => (
                                <TableRow key={product.id}>
                                    <TableCell className="font-medium">{product.name}</TableCell>
                                    <TableCell>{product.unitLabel}</TableCell>
                                    <TableCell className="text-right">{product.basePrice.toLocaleString("fr-FR")} FCFA</TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(product)}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-destructive hover:text-destructive"
                                                onClick={() => {
                                                    if (window.confirm("Supprimer ce produit ?")) {
                                                        deleteProduct(product.id);
                                                    }
                                                }}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {products.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                                        Aucun produit. Ajoutez-en un pour commencer.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingProduct ? "Modifier le produit" : "Ajouter un produit"}</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Nom</Label>
                                <Input
                                    id="name"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="Ex: Riz Sana 25kg"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="unit">Unité</Label>
                                <Input
                                    id="unit"
                                    value={formData.unitLabel}
                                    onChange={(e) => setFormData({ ...formData, unitLabel: e.target.value })}
                                    placeholder="Ex: Sac 25kg"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="price">Prix de base (FCFA)</Label>
                                <Input
                                    id="price"
                                    type="number"
                                    min="0"
                                    value={formData.basePrice}
                                    onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
                                    placeholder="Ex: 9500"
                                    required
                                />
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Annuler</Button>
                                <Button type="submit">Enregistrer</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </AppLayout>
    );
};

export default Products;
