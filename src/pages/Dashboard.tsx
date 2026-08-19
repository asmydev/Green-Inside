import { useAppStore } from "@/context/AppContext";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { Users, ShoppingCart, TrendingUp, Package } from "lucide-react";

const Dashboard = () => {
    const { sales, employees, products } = useAppStore();

    const totalAmount = sales.reduce((sum, s) => sum + s.total, 0);
    const totalSalesCount = sales.length;
    const averageBasket = totalSalesCount > 0 ? Math.round(totalAmount / totalSalesCount) : 0;

    // --- Chart Data Preparation ---
    // Sales by Employee
    const salesByEmployee = employees.map(emp => {
        const empSales = sales.filter(s => s.employeeId === emp.id);
        const total = empSales.reduce((sum, s) => sum + s.total, 0);
        return {
            name: emp.name.split(' ')[0], // First name only for brevity
            fullName: emp.name,
            total: total,
        };
    }).sort((a, b) => b.total - a.total).slice(0, 7); // Top 7

    // Top Products
    const topProducts = products.map(prod => {
        const prodSales = sales.filter(s => s.productId === prod.id);
        const quantity = prodSales.reduce((sum, s) => sum + s.quantity, 0);
        return {
            name: prod.name,
            quantity: quantity
        };
    }).sort((a, b) => b.quantity - a.quantity).slice(0, 5);


    return (
        <AppLayout>
            <div className="space-y-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Tableau de bord</h1>
                    <p className="text-muted-foreground">Vue d'ensemble des activités de vente.</p>
                </div>

                {/* KPI Cards */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Chiffre d'affaires</CardTitle>
                            <TrendingUp className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{totalAmount.toLocaleString("fr-FR")} FCFA</div>
                            <p className="text-xs text-muted-foreground">Total des ventes enregistrées</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Nombre de ventes</CardTitle>
                            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{totalSalesCount}</div>
                            <p className="text-xs text-muted-foreground">Transactions effectuées</p>
                        </CardContent>
                    </Card>


                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Produits actifs</CardTitle>
                            <Package className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{products.length}</div>
                            <p className="text-xs text-muted-foreground">Nombre de références</p>
                        </CardContent>
                    </Card>
                </div>

                {/* Charts & Top Lists */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                    {/* Main Chart */}
                    <Card className="col-span-4">
                        <CardHeader>
                            <CardTitle>Top Personnels</CardTitle>
                        </CardHeader>
                        <CardContent className="pl-2">
                            <ResponsiveContainer width="100%" height={350}>
                                <BarChart data={salesByEmployee}>
                                    <XAxis
                                        dataKey="name"
                                        stroke="#888888"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <YAxis
                                        stroke="#888888"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={(value) => `${value}`} // Simplify large numbers if needed
                                    />
                                    <Tooltip
                                        formatter={(value: number) => [`${value.toLocaleString("fr-FR")} FCFA`, "Ventes"]}
                                        labelFormatter={(label) => `Personnel : ${label}`}
                                    />
                                    <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>

                    {/* Top Products List */}
                    <Card className="col-span-3">
                        <CardHeader>
                            <CardTitle>Top Produits</CardTitle>
                            <p className="text-sm text-muted-foreground">
                                Quantité de chaque produit vendu
                            </p>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {topProducts.map((prod, i) => (
                                    <div key={prod.name} className="flex items-center">
                                        <div className="ml-4 space-y-1">
                                            <p className="text-sm font-medium leading-none">{prod.name}</p>
                                            <p className="text-sm text-muted-foreground">
                                                {prod.quantity} vendus
                                            </p>
                                        </div>
                                        <div className="ml-auto font-bold opacity-80">#{i + 1}</div>
                                    </div>
                                ))}
                                {topProducts.length === 0 && <p className="text-sm text-muted-foreground">Aucune vente enregistrée.</p>}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
};

export default Dashboard;
