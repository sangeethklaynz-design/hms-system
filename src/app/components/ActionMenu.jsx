import { Eye, Edit2, Trash2, MoreVertical, Plus } from "lucide-react";

/** Shared class names for table row action menus across the app. */
export const actionMenuStyles = {
  trigger: "text-gray-400 hover:text-gray-600 p-1 cursor-pointer",
  panel:
    "fixed z-20 w-[140px] bg-white border border-gray-100 rounded-xl shadow-md py-1 text-left text-xs font-bold text-gray-700 -translate-x-[105%] -translate-y-1/2",
  itemView:
    "w-full px-2.5 py-1.5 hover:bg-purple-50/50 flex items-center gap-1.5 text-gray-800 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors",
  itemEdit:
    "w-full px-2.5 py-1.5 hover:bg-purple-50/50 flex items-center gap-1.5 text-gray-800 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors",
  itemDelete:
    "w-full px-2.5 py-1.5 hover:bg-red-50/50 flex items-center gap-1.5 text-gray-800 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors",
  iconView: "text-purple-500",
  iconEdit: "text-purple-500",
  iconDelete: "text-red-500",
};

/**
 * Default table actions dropdown.
 * Pass any combination of onView / onEdit / onAddOns / onDelete.
 * Labels default to "View Details", "Edit Details", "Add-ons", "Delete".
 */
export function ActionMenu({
  open,
  position,
  onClose,
  onToggle,
  onView,
  onEdit,
  onAddOns,
  onDelete,
  extraItems = [],
  viewLabel = "View Details",
  editLabel = "Edit Details",
  addOnsLabel = "Add-ons",
  deleteLabel = "Delete",
  panelClassName = "",
}) {
  return (
    <div className="flex justify-center">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle?.(e);
        }}
        className={actionMenuStyles.trigger}
      >
        <MoreVertical size={16} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={onClose} />
          <div
            className={`${actionMenuStyles.panel} ${panelClassName}`.trim()}
            style={{ top: `${position.top}px`, left: `${position.left}px` }}
          >
            {onView && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onView();
                }}
                className={actionMenuStyles.itemView}
              >
                <Eye size={12} className={actionMenuStyles.iconView} /> {viewLabel}
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit();
                }}
                className={actionMenuStyles.itemEdit}
              >
                <Edit2 size={12} className={actionMenuStyles.iconEdit} /> {editLabel}
              </button>
            )}
            {onAddOns && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAddOns();
                }}
                className={actionMenuStyles.itemEdit}
              >
                <Plus size={12} className={actionMenuStyles.iconEdit} /> {addOnsLabel}
              </button>
            )}
            {extraItems.filter(Boolean).map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key || item.label || idx}
                  type="button"
                  onClick={() => {
                    onClose();
                    item.onClick?.();
                  }}
                  className={item.danger ? actionMenuStyles.itemDelete : actionMenuStyles.itemEdit}
                >
                  {Icon && (
                    <Icon
                      size={12}
                      className={item.iconClassName || (item.danger ? actionMenuStyles.iconDelete : actionMenuStyles.iconEdit)}
                    />
                  )}
                  {item.label}
                </button>
              );
            })}
            {onDelete && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete();
                }}
                className={actionMenuStyles.itemDelete}
              >
                <Trash2 size={12} className={actionMenuStyles.iconDelete} /> {deleteLabel}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
