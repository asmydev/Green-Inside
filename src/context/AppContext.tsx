import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { z } from "zod";
import { Toaster } from "@/components/ui/toaster";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

// --- Types ---
export type Employee = {
    id: string;
    name: string;
    role: string;
};

export type Product = {
    id: string;
    name: string;
    unitLabel: string;
    basePrice: number;
};

export type SaleLine = {
    id: string;
    employeeId: string;
    productId: string;
    quantity: number;
    unitPrice: number;
    total: number;
    createdAt: string;
};

// --- Initial Data ---
const INITIAL_EMPLOYEES: Employee[] = [
    { id: "souaibou-amadou", name: "Souaibou Amadou", role: "CA" },
    { id: "abdouraman-nassourou", name: "Abdouraman Nassourou", role: "Comptable" },
    { id: "hamidou-bouba", name: "Hamidou Bouba", role: "Commercial" },
    { id: "alioum-hamadou", name: "Alioum Hamadou", role: "Facturier" },
    { id: "hamadou-adama", name: "Hamadou Adama", role: "Magasinier P" },
    { id: "abdouraman-umar", name: "Abdouraman Umar", role: "Magasinier A" },
    { id: "adamou-mamoudou", name: "Adamou Mamoudou", role: "Vendeur 1" },
    { id: "haman-sali", name: "Haman Sali", role: "Vendeur 2" },
    { id: "aboubakar-siddik", name: "Aboubakar Siddik", role: "Caissier" },
    { id: "boubakary-njidda", name: "Boubakary Njidda", role: "Chauffeur" },
    { id: "kamaldine-oumarou", name: "Kamaldine Oumarou", role: "Vendeur 3" },
    { id: "asmaou", name: "Asmaou", role: "Informaticienne" },
];

const INITIAL_PRODUCTS: Product[] = [
    { id: "sana-25-25", name: "Riz Sana Indien 25kg", unitLabel: "Sac 25kg", basePrice: 9500 },
    { id: "sana-25-50", name: "Riz Sana Indien 50kg", unitLabel: "Sac 50kg", basePrice: 18500 },
];

// --- Constants ---
export const DISCOUNT_RATE = 0.25;

// --- Context ---
interface AppContextType {
    employees: Employee[];
    products: Product[];
    sales: SaleLine[];
    isLoading: boolean;

    addEmployee: (employee: Employee) => Promise<void>;
    updateEmployee: (id: string, updates: Partial<Employee>) => Promise<void>;
    deleteEmployee: (id: string) => Promise<void>;

    addProduct: (product: Product) => Promise<void>;
    updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
    deleteProduct: (id: string) => Promise<void>;

    addSale: (sale: SaleLine) => Promise<void>;
    cancelSale: (id: string) => Promise<void>;
    resetSales: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [sales, setSales] = useState<SaleLine[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Fetch Initial Data
    const fetchData = async () => {
        setIsLoading(true);
        try {
            // Employees
            const { data: empData, error: empError } = await supabase.from('employees').select('*');
            if (empError) throw empError;

            let currentEmployees = empData as Employee[];
            if (currentEmployees.length === 0) {
                // Seed initial employees
                const { error: seedError } = await supabase.from('employees').insert(INITIAL_EMPLOYEES);
                if (!seedError) currentEmployees = INITIAL_EMPLOYEES;
            }
            setEmployees(currentEmployees);

            // Products
            const { data: prodData, error: prodError } = await supabase.from('products').select('*');
            if (prodError) throw prodError;

            let currentProducts = prodData as Product[];
            if (currentProducts.length === 0) {
                // Seed initial products
                const { error: seedError } = await supabase.from('products').insert(INITIAL_PRODUCTS);
                if (!seedError) currentProducts = INITIAL_PRODUCTS;
            }
            setProducts(currentProducts);

            // Sales
            const { data: salesData, error: salesError } = await supabase.from('sales').select('*');
            if (salesError) throw salesError;
            setSales(salesData as SaleLine[]);

        } catch (error) {
            console.error("Error fetching data:", error);
            toast.error("Erreur de chargement des données");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();

        // Realtime Subscriptions
        const channels = supabase.channel('custom-all-channel')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'employees' },
                () => {
                    supabase.from('employees').select('*').then(({ data }) => {
                        if (data) setEmployees(data as Employee[]);
                    });
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'products' },
                () => {
                    supabase.from('products').select('*').then(({ data }) => {
                        if (data) setProducts(data as Product[]);
                    });
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'sales' },
                () => {
                    supabase.from('sales').select('*').then(({ data }) => {
                        if (data) setSales(data as SaleLine[]);
                    });
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channels);
        };
    }, []);

    // Actions
    const addEmployee = async (employee: Employee) => {
        try {
            const { error } = await supabase.from('employees').insert(employee);
            if (error) throw error;
            setEmployees((prev) => [...prev, employee]);
            toast.success("Personnel ajouté avec succès");
        } catch (error) {
            console.error("Error adding employee:", error);
            toast.error("Erreur lors de l'ajout");
        }
    };

    const updateEmployee = async (id: string, updates: Partial<Employee>) => {
        try {
            const { error } = await supabase.from('employees').update(updates).eq('id', id);
            if (error) throw error;
            setEmployees(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
            toast.success("Personnel mis à jour");
        } catch (error) {
            console.error("Error updating employee:", error);
            toast.error("Erreur lors de la mise à jour");
        }
    };

    const deleteEmployee = async (id: string) => {
        try {
            const { error } = await supabase.from('employees').delete().eq('id', id);
            if (error) throw error;
            setEmployees(prev => prev.filter(e => e.id !== id));
            toast.success("Personnel supprimé");
        } catch (error) {
            console.error("Error deleting employee:", error);
            toast.error("Erreur lors de la suppression");
        }
    };

    const addProduct = async (product: Product) => {
        try {
            const { error } = await supabase.from('products').insert(product);
            if (error) throw error;
            setProducts(prev => [...prev, product]);
            toast.success("Produit ajouté");
        } catch (error) {
            console.error("Error adding product:", error);
            toast.error("Erreur ajout produit");
        }
    };

    const updateProduct = async (id: string, updates: Partial<Product>) => {
        try {
            const { error } = await supabase.from('products').update(updates).eq('id', id);
            if (error) throw error;
            setProducts(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
            toast.success("Produit mis à jour");
        } catch (error) {
            console.error("Error updating product:", error);
            toast.error("Erreur maj produit");
        }
    };

    const deleteProduct = async (id: string) => {
        try {
            const { error } = await supabase.from('products').delete().eq('id', id);
            if (error) throw error;
            setProducts(prev => prev.filter(p => p.id !== id));
            toast.success("Produit supprimé");
        } catch (error) {
            console.error("Error deleting product:", error);
            toast.error("Erreur suppression produit");
        }
    };

    const addSale = async (newSale: SaleLine) => {
        try {
            // Check if exists to accumulate (Application logic choice: aggregate or new row?)
            // The original logic aggregated if employee+product match. 
            // In SQL, we should probably query first.
            const existingIndex = sales.findIndex(
                (s) => s.employeeId === newSale.employeeId && s.productId === newSale.productId
            );

            if (existingIndex !== -1) {
                const existingSale = sales[existingIndex];
                const updates = {
                    quantity: Number(existingSale.quantity) + Number(newSale.quantity),
                    total: Number(existingSale.total) + Number(newSale.total),
                };
                const { error } = await supabase.from('sales').update(updates).eq('id', existingSale.id);
                if (error) throw error;

                setSales(prev => {
                    const newSales = [...prev];
                    newSales[existingIndex] = { ...existingSale, ...updates };
                    return newSales;
                });
            } else {
                const { error } = await supabase.from('sales').insert(newSale);
                if (error) throw error;
                setSales(prev => [newSale, ...prev]);
            }
            toast.success("Vente enregistrée");
        } catch (error) {
            console.error("Error adding sale:", error);
            toast.error("Erreur enregistrement vente");
        }
    };

    const cancelSale = async (id: string) => {
        try {
            const { error } = await supabase.from('sales').delete().eq('id', id);
            if (error) throw error;
            setSales(prev => prev.filter(s => s.id !== id));
            toast.info("Vente annulée");
        } catch (error) {
            console.error("Error cancelling sale:", error);
            toast.error("Erreur annulation vente");
        }
    };

    const resetSales = async () => {
        try {
            // Delete all sales
            // Note: delete() requires a filter. To delete all, we can use a condition that is always true or multiple IDs.
            // Safest way without 'delete all' permission issues is iteration or specific high level key.
            // Or simpler: truncate if getting admin api, but here we are public.
            // Let's delete where id is not null (hacky but works if RLS allows)
            const { error } = await supabase.from('sales').delete().neq('id', '0');
            if (error) throw error;
            setSales([]);
            toast.warning("Toutes les ventes ont été réinitialisées");
        } catch (error) {
            console.error("Error resetting sales:", error);
            toast.error("Erreur réinitialisation");
        }
    };

    return (
        <AppContext.Provider
            value={{
                employees,
                products,
                sales,
                isLoading,
                addEmployee,
                updateEmployee,
                deleteEmployee,
                addProduct,
                updateProduct,
                deleteProduct,
                addSale,
                cancelSale,
                resetSales,
            }}
        >
            {children}
        </AppContext.Provider>
    );
};

export const useAppStore = () => {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error("useAppStore must be used within an AppProvider");
    }
    return context;
};

