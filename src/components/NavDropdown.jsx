import { useEffect, useId, useRef, useState } from "react";

export default function NavDropdown({
  label,
  options,
  value,
  onChange,
  defaultOpen = false,
  variant = "plain",
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [activeIndex, setActiveIndex] = useState(0);
  const dropdownId = useId();
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);
  const hasMountedRef = useRef(false);
  const selectedIndex = Math.max(
    options.findIndex((option) => option.value === value),
    0
  );
  const selectedOption = options[selectedIndex];
  const triggerLabel = value ? selectedOption?.label : label;

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      const dropdown = dropdownRef.current;
      if (
        !dropdown ||
        getComputedStyle(dropdown).visibility === "hidden" ||
        getComputedStyle(dropdown).display === "none"
      ) {
        return;
      }

      if (!dropdown.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    if (isOpen) {
      optionRefs.current[activeIndex]?.focus();
    }
  }, [activeIndex, isOpen]);

  const openAt = (index) => {
    if (options.length === 0) return;
    setActiveIndex(index);
    setIsOpen(true);
  };

  const moveActiveOption = (index) => {
    setActiveIndex((index + options.length) % options.length);
  };

  const chooseOption = (option) => {
    onChange(option.value);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (isOpen) {
        optionRefs.current[selectedIndex]?.focus();
      } else {
        openAt(selectedIndex);
      }
    } else if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      setIsOpen(false);
    }
  };

  const handleOptionKeyDown = (event, index) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActiveOption(index + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActiveOption(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  };

  return (
    <div
      className={`nav-dropdown nav-dropdown--${variant}`}
      ref={dropdownRef}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="nav-dropdown-trigger"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${dropdownId}-options`}
        onClick={() => {
          if (isOpen) {
            setIsOpen(false);
          } else {
            openAt(selectedIndex);
          }
        }}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="nav-dropdown-label">
          {triggerLabel || label}
        </span>
        <span
          className="nav-dropdown-chevron"
          aria-hidden="true"
        />
      </button>
      {isOpen && (
        <div
          id={`${dropdownId}-options`}
          className="nav-dropdown-menu"
          role="listbox"
          aria-label={label}
        >
          {options.map((option, index) => (
            <button
              key={option.value}
              ref={(element) => {
                optionRefs.current[index] = element;
              }}
              type="button"
              className="nav-dropdown-option"
              role="option"
              aria-selected={option.value === value}
              tabIndex={activeIndex === index ? 0 : -1}
              onClick={() => chooseOption(option)}
              onKeyDown={(event) => handleOptionKeyDown(event, index)}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
