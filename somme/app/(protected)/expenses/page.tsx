"use client";

import { useExpensesManagement } from "@/hooks/use-expenses-management";
import { ExpensesHeader } from "@/components/expenses/expenses-header";
import { ExpensesContent } from "@/components/expenses/expenses-content";
import { ExpensesDialogs } from "@/components/expenses/expenses-dialogs";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";

export default function ExpensesPage() {
    const { canView, canCreate, canEdit, canDelete, canViewDetails, canToggleStatus } = usePermissions();
    
    const {
        expenses,
        isLoading,
        search,
        categoryFilter,
        dateFilter,
        itemsPerPage,
        currentPage,
        formOpen,
        deleteDialogOpen,
        selectedExpense,
        expenseToDelete,
        detailsOpen,
        paginatedExpenses,
        totalPages,
        stats,
        emptyMessage,
        categories,
        setSearch,
        setCategoryFilter,
        setDateFilter,
        setItemsPerPage,
        setCurrentPage,
        setFormOpen,
        setDeleteDialogOpen,
        setDetailsOpen,
        handleNew,
        handleEdit,
        handleView,
        handleDelete,
        confirmDelete,
        handleFormSuccess,
    } = useExpensesManagement();

    if (!canView("expenses")) {
        return <NoPermission />;
    }

    return (
        <div className="space-y-4 md:space-y-6">
            <ExpensesHeader 
                onCreateNew={handleNew} 
                canCreate={canCreate("expenses")} 
            />

            <ExpensesContent
                expenses={expenses}
                paginatedExpenses={paginatedExpenses}
                isLoading={isLoading}
                emptyMessage={emptyMessage}
                search={search}
                categoryFilter={categoryFilter}
                dateFilter={dateFilter}
                itemsPerPage={itemsPerPage}
                currentPage={currentPage}
                totalPages={totalPages}
                stats={stats}
                categories={categories}
                onSearchChange={setSearch}
                onCategoryFilterChange={setCategoryFilter}
                onDateFilterChange={setDateFilter}
                onItemsPerPageChange={setItemsPerPage}
                onPageChange={setCurrentPage}
                onEdit={handleEdit}
                onView={handleView}
                onDelete={handleDelete}
                canEdit={canEdit("expenses")}
                canDelete={canDelete("expenses")}
                canViewDetails={canViewDetails("expenses")}
            />

            <ExpensesDialogs
                formOpen={formOpen}
                onFormOpenChange={setFormOpen}
                selectedExpense={selectedExpense}
                onFormSuccess={handleFormSuccess}
                deleteDialogOpen={deleteDialogOpen}
                onDeleteDialogOpenChange={setDeleteDialogOpen}
                onDeleteConfirm={confirmDelete}
                expenseToDelete={expenseToDelete}
                detailsOpen={detailsOpen}
                onDetailsOpenChange={setDetailsOpen}
                expenseToView={selectedExpense}
            />
        </div>
    );
}
