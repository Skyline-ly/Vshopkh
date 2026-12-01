import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import "../styles/adminSelect.css";

export default function AdminSelect({
  ariaLabel,
  className = "",
  disabled = false,
  fullWidth = false,
  id,
  onChange,
  options,
  required = false,
  value,
  wrapperClassName = "",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuPosition, setMenuPosition] = useState(null);
  const selectId = useId();
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const optionRefs = useRef([]);
  const selectedIndex = Math.max(
    options.findIndex((option) => option.value === value),
    0
  );
  const selectedOption = options[selectedIndex];

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const menuHeight = Math.min(menuRef.current?.scrollHeight || options.length * 38 + 10, 320);
    const availableBelow = Math.max(0, window.innerHeight - rect.bottom - 8);
    const availableAbove = Math.max(0, rect.top - 8);
    const opensAbove = availableBelow < menuHeight && availableAbove > availableBelow;
    const availableSpace = opensAbove ? availableAbove : availableBelow;
    const maxHeight = Math.max(80, Math.min(320, availableSpace));
    const width = Math.min(rect.width, window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const top = opensAbove
      ? Math.max(8, rect.top - Math.min(menuHeight, maxHeight) - 4)
      : rect.bottom + 4;

    setMenuPosition({ left, maxHeight, top, width });
  }, [options.length]);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    setMenuPosition(null);
  }, []);

  const openMenu = () => {
    setActiveIndex(selectedIndex);
    updateMenuPosition();
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        !wrapperRef.current?.contains(event.target) &&
        !menuRef.current?.contains(event.target)
      ) {
        closeMenu();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [closeMenu, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    window.addEventListener("resize", updateMenuPosition);
    window.addEventListener("scroll", updateMenuPosition, true);
    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      window.removeEventListener("scroll", updateMenuPosition, true);
    };
  }, [isOpen, updateMenuPosition]);

  useEffect(() => {
    if (isOpen) {
      optionRefs.current[activeIndex]?.focus({ preventScroll: true });
    }
  }, [activeIndex, isOpen]);

  const chooseOption = (option) => {
    onChange(option.value);
    closeMenu();
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openMenu();
    } else if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      closeMenu();
    }
  };

  const handleOptionKeyDown = (event, index) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index - 1 + options.length) % options.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeMenu();
      triggerRef.current?.focus();
    } else if (event.key === "Tab") {
      closeMenu();
    }
  };

  return (
    <>
      <div
        ref={wrapperRef}
        className={`admin-select ${fullWidth ? "admin-select--full-width" : ""} ${wrapperClassName}`.trim()}
      >
        <button
          ref={triggerRef}
          id={id}
          type="button"
          className={`admin-select-trigger ${className}`.trim()}
          aria-label={ariaLabel}
          aria-required={required || undefined}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={`${selectId}-options`}
          disabled={disabled}
          onClick={() => (isOpen ? closeMenu() : openMenu())}
          onKeyDown={handleTriggerKeyDown}
        >
          <span className="admin-select-trigger__label">
            {selectedOption?.label || ""}
          </span>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      </div>
      {isOpen &&
        menuPosition &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            id={`${selectId}-options`}
            className="admin-select-menu"
            role="listbox"
            aria-label={ariaLabel}
            style={menuPosition}
          >
            {options.map((option, index) => (
              <button
                key={option.value || `option-${index}`}
                ref={(element) => {
                  optionRefs.current[index] = element;
                }}
                type="button"
                className="admin-select-option"
                role="option"
                aria-selected={option.value === value}
                tabIndex={activeIndex === index ? 0 : -1}
                onPointerMove={(event) => {
                  if (event.pointerType === "mouse") setActiveIndex(index);
                }}
                onClick={() => chooseOption(option)}
                onKeyDown={(event) => handleOptionKeyDown(event, index)}
              >
                <span
                  className="admin-select-option__indicator"
                  aria-hidden="true"
                >
                  {option.value === value ? <Check size={14} /> : null}
                </span>
                <span>{option.label}</span>
              </button>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
