import { FormSwitch } from "@components/FormSwitch";
import { Text as VcText, type TextColor, type TextSize, type TextWeight } from "@components/Text";
import type { CSSProperties, ReactNode } from "react";

/**
 * Discord's design-system Text/FormSwitch left @webpack/common.
 * These wrappers keep the variant strings already used in the tracker.
 */
const VARIANTS: Record<string, { size: TextSize; weight: TextWeight }> = {
    "heading-lg/semibold": { size: "lg", weight: "semibold" },
    "heading-md/semibold": { size: "md", weight: "semibold" },
    "text-md/semibold": { size: "md", weight: "semibold" },
    "text-md/medium": { size: "md", weight: "medium" },
    "text-md/normal": { size: "md", weight: "normal" },
    "text-sm/semibold": { size: "sm", weight: "semibold" },
    "text-sm/normal": { size: "sm", weight: "normal" },
    "text-sm/bold": { size: "sm", weight: "bold" },
    "text-xs/normal": { size: "xs", weight: "normal" },
    "text-xs/bold": { size: "xs", weight: "bold" },
};

export function Text({
    variant,
    color,
    children,
    className,
    style,
}: {
    variant?: string;
    /** Old Discord color token. Only "header-secondary" is used. */
    color?: string;
    children?: ReactNode;
    className?: string;
    style?: CSSProperties;
}) {
    const mapped = (variant && VARIANTS[variant]) || { size: "md" as const, weight: "normal" as const };
    const mappedColor: TextColor | undefined = color === "header-secondary" ? "text-muted" : undefined;
    const tag = variant?.startsWith("heading-") ? "div" : "span";

    return (
        <VcText tag={tag} size={mapped.size} weight={mapped.weight} color={mappedColor} className={className} style={style}>
            {children}
        </VcText>
    );
}

/** Old FormSwitchCompat used children as the title and `note` as the description. */
export function FormSwitchCompat({
    note,
    children,
    value,
    onChange,
    disabled,
}: {
    note?: ReactNode;
    children?: ReactNode;
    value: boolean;
    onChange: (value: boolean) => void;
    disabled?: boolean;
}) {
    return (
        <FormSwitch
            title={children}
            description={note}
            value={value}
            onChange={onChange}
            disabled={disabled}
            hideBorder
        />
    );
}
