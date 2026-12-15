"use client";

import type { Popover as PopoverPrimitive } from "@base-ui/react/popover";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { useAnimationFrame } from "@base-ui/utils/useAnimationFrame";
import { useControlled } from "@base-ui/utils/useControlled";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useStableCallback } from "@base-ui/utils/useStableCallback";
import { useValueAsRef } from "@base-ui/utils/useValueAsRef";
import { cn } from "cn";
import * as React from "react";

import { VisuallyHiddenInput } from "@/registry/bases/base/components/visually-hidden-input";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/registry/bases/base/ui/command";
import { Input } from "@/registry/bases/base/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/bases/base/ui/popover";
import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const ROOT_NAME = "PhoneInput";
const COUNTRY_SELECT_NAME = "PhoneInputCountrySelect";
const FIELD_NAME = "PhoneInputField";

/**
 * @see https://github.com/mukeshsoni/country-telephone-data/blob/master/country_telephone_data.js
 * @see https://github.com/catamphetamine/libphonenumber-js/blob/master/metadata.max.json
 * @format [iso2, dialCode, nationalLengths, hasTrunkPrefix]
 */
const COUNTRY_DATA: [string, string, number[], boolean][] = [
  ["af", "93", [9], true],
  ["ax", "358", [6, 7, 8, 9, 10], true],
  ["al", "355", [8, 9], true],
  ["dz", "213", [8, 9], true],
  ["as", "1684", [7], false],
  ["ad", "376", [6, 9], false],
  ["ao", "244", [9], false],
  ["ai", "1264", [7], false],
  ["ag", "1268", [7], false],
  ["ar", "54", [10, 11], true],
  ["am", "374", [8], true],
  ["aw", "297", [7], false],
  ["au", "61", [9], true],
  ["at", "43", [4, 5, 6, 7, 8, 9, 10, 11, 12, 13], true],
  ["az", "994", [9], true],
  ["bs", "1242", [7], false],
  ["bh", "973", [8], false],
  ["bd", "880", [6, 7, 8, 9, 10], true],
  ["bb", "1246", [7], false],
  ["by", "375", [9], true],
  ["be", "32", [8, 9], true],
  ["bz", "501", [7], false],
  ["bj", "229", [8, 10], false],
  ["bm", "1441", [7], false],
  ["bt", "975", [7, 8], false],
  ["bo", "591", [8], true],
  ["ba", "387", [8, 9], true],
  ["bw", "267", [7, 8], false],
  ["br", "55", [10, 11], true],
  ["io", "246", [7], false],
  ["vg", "1284", [7], false],
  ["bn", "673", [7], false],
  ["bg", "359", [6, 7, 8, 9], true],
  ["bf", "226", [8], false],
  ["bi", "257", [8], false],
  ["kh", "855", [8, 9], true],
  ["cm", "237", [9], false],
  ["ca", "1", [10], false],
  ["cv", "238", [7], false],
  ["bq", "599", [7], false],
  ["ky", "1345", [7], false],
  ["cf", "236", [8], false],
  ["td", "235", [8], false],
  ["cl", "56", [9], false],
  ["cn", "86", [7, 8, 9, 10, 11], true],
  ["co", "57", [8, 10], true],
  ["km", "269", [7], false],
  ["cd", "243", [7, 8, 9, 10], true],
  ["cg", "242", [9], false],
  ["ck", "682", [5], false],
  ["cr", "506", [8], false],
  ["ci", "225", [10], false],
  ["hr", "385", [8, 9], true],
  ["cu", "53", [6, 7, 8, 10], true],
  ["cw", "599", [7, 8], false],
  ["cy", "357", [8], false],
  ["cz", "420", [9], false],
  ["dk", "45", [8], false],
  ["dj", "253", [8], false],
  ["dm", "1767", [7], false],
  ["do", "1", [10], false],
  ["ec", "593", [8, 9], true],
  ["eg", "20", [8, 9, 10], true],
  ["sv", "503", [8], false],
  ["gq", "240", [9], false],
  ["er", "291", [7], true],
  ["ee", "372", [7, 8], false],
  ["et", "251", [9], true],
  ["fk", "500", [5], false],
  ["fo", "298", [6], false],
  ["fj", "679", [7], false],
  ["fi", "358", [5, 6, 7, 8, 9, 10], true],
  ["fr", "33", [9], true],
  ["gf", "594", [9], true],
  ["pf", "689", [8], false],
  ["ga", "241", [7, 8], false],
  ["gm", "220", [7], false],
  ["ge", "995", [9], true],
  ["de", "49", [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], true],
  ["gh", "233", [9], true],
  ["gi", "350", [8], false],
  ["gr", "30", [10], false],
  ["gl", "299", [6], false],
  ["gd", "1473", [7], false],
  ["gp", "590", [9], true],
  ["gu", "1671", [7], false],
  ["gt", "502", [8], false],
  ["gg", "44", [10], true],
  ["gn", "224", [8, 9], false],
  ["gw", "245", [9], false],
  ["gy", "592", [7], false],
  ["ht", "509", [8], false],
  ["hn", "504", [8], false],
  ["hk", "852", [8], false],
  ["hu", "36", [8, 9], true],
  ["is", "354", [7, 9], false],
  ["in", "91", [10], true],
  ["id", "62", [7, 8, 9, 10, 11, 12], true],
  ["ir", "98", [6, 7, 10], true],
  ["iq", "964", [8, 9, 10], true],
  ["ie", "353", [7, 8, 9, 10], true],
  ["im", "44", [10], true],
  ["il", "972", [8, 9, 11, 12], true],
  ["it", "39", [6, 7, 8, 9, 10, 11], false],
  ["jm", "1876", [7], false],
  ["jp", "81", [9, 10], true],
  ["je", "44", [10], true],
  ["jo", "962", [8, 9], true],
  ["kz", "7", [10], true],
  ["ke", "254", [7, 8, 9], true],
  ["ki", "686", [5, 8], true],
  ["xk", "383", [8, 9, 10, 11, 12], true],
  ["kw", "965", [8], false],
  ["kg", "996", [9], true],
  ["la", "856", [8, 10], true],
  ["lv", "371", [8], false],
  ["lb", "961", [7, 8], true],
  ["ls", "266", [8], false],
  ["lr", "231", [7, 8, 9], true],
  ["ly", "218", [9], true],
  ["li", "423", [7, 9], true],
  ["lt", "370", [8], true],
  ["lu", "352", [4, 5, 6, 7, 8, 9, 10, 11], false],
  ["mo", "853", [8], false],
  ["mk", "389", [8], true],
  ["mg", "261", [9], true],
  ["mw", "265", [7, 9], true],
  ["my", "60", [8, 9, 10], true],
  ["mv", "960", [7], false],
  ["ml", "223", [8], false],
  ["mt", "356", [8], false],
  ["mh", "692", [7], true],
  ["mq", "596", [9], true],
  ["mr", "222", [8], false],
  ["mu", "230", [7, 8], false],
  ["mx", "52", [10], false],
  ["fm", "691", [7], false],
  ["md", "373", [8], true],
  ["mc", "377", [8, 9], true],
  ["mn", "976", [8, 9, 10], true],
  ["me", "382", [8], true],
  ["ms", "1664", [7], false],
  ["ma", "212", [9], true],
  ["mz", "258", [8, 9], false],
  ["mm", "95", [6, 7, 8, 9, 10], true],
  ["na", "264", [8, 9], true],
  ["nr", "674", [7], false],
  ["np", "977", [8, 10], true],
  ["nl", "31", [9, 11], true],
  ["nc", "687", [6], false],
  ["nz", "64", [8, 9, 10], true],
  ["ni", "505", [8], false],
  ["ne", "227", [8], false],
  ["ng", "234", [8, 10], true],
  ["nu", "683", [4, 7], false],
  ["nf", "672", [6], false],
  ["kp", "850", [8, 10], true],
  ["mp", "1670", [7], false],
  ["no", "47", [8], false],
  ["om", "968", [8], false],
  ["pk", "92", [9, 10], true],
  ["pw", "680", [7], false],
  ["ps", "970", [8, 9], true],
  ["pa", "507", [7, 8], false],
  ["pg", "675", [7, 8], false],
  ["py", "595", [7, 8, 9], true],
  ["pe", "51", [8, 9], true],
  ["ph", "63", [6, 8, 9, 10], true],
  ["pl", "48", [7, 9], false],
  ["pt", "351", [9], false],
  ["pr", "1", [10], false],
  ["qa", "974", [8], false],
  ["re", "262", [9], true],
  ["ro", "40", [6, 9], true],
  ["ru", "7", [10], true],
  ["rw", "250", [8, 9], true],
  ["bl", "590", [9], true],
  ["sh", "290", [4, 5], false],
  ["kn", "1869", [7], false],
  ["lc", "1758", [7], false],
  ["mf", "590", [9], true],
  ["pm", "508", [6, 9], true],
  ["vc", "1784", [7], false],
  ["ws", "685", [5, 6, 7, 10], false],
  ["sm", "378", [8, 10], false],
  ["st", "239", [7], false],
  ["sa", "966", [9], true],
  ["sn", "221", [9], false],
  ["rs", "381", [7, 8, 9, 10, 11, 12], true],
  ["sc", "248", [7], false],
  ["sl", "232", [8], true],
  ["sg", "65", [8], false],
  ["sx", "1721", [7], false],
  ["sk", "421", [6, 7, 9], true],
  ["si", "386", [8], true],
  ["sb", "677", [5, 7], false],
  ["so", "252", [6, 7, 8, 9], true],
  ["za", "27", [5, 6, 7, 8, 9], true],
  ["kr", "82", [5, 6, 8, 9, 10], true],
  ["ss", "211", [9], true],
  ["es", "34", [9], false],
  ["lk", "94", [9], true],
  ["sd", "249", [9], true],
  ["sr", "597", [6, 7], false],
  ["sz", "268", [8], false],
  ["se", "46", [7, 8, 9], true],
  ["ch", "41", [9], true],
  ["sy", "963", [8, 9], true],
  ["tw", "886", [8, 9], true],
  ["tj", "992", [9], false],
  ["tz", "255", [9], true],
  ["th", "66", [8, 9], true],
  ["tl", "670", [7, 8], false],
  ["tg", "228", [8], false],
  ["tk", "690", [4, 5, 6, 7], false],
  ["to", "676", [5, 7], false],
  ["tt", "1868", [7], false],
  ["tn", "216", [8], false],
  ["tr", "90", [10], true],
  ["tm", "993", [8], true],
  ["tc", "1649", [7], false],
  ["tv", "688", [5, 6, 7], false],
  ["vi", "1340", [7], false],
  ["ug", "256", [9], true],
  ["ua", "380", [9], true],
  ["ae", "971", [8, 9], true],
  ["gb", "44", [9, 10], true],
  ["us", "1", [10], false],
  ["uy", "598", [8], true],
  ["uz", "998", [9], false],
  ["vu", "678", [5, 7], false],
  ["va", "39", [6, 7, 8, 9, 10, 11], false],
  ["ve", "58", [10], true],
  ["vn", "84", [9, 10], true],
  ["wf", "681", [6], false],
  ["eh", "212", [9], true],
  ["ye", "967", [7, 8, 9], true],
  ["zm", "260", [9], true],
  ["zw", "263", [5, 6, 7, 8, 9, 10], true],
];

interface Country {
  code: string;
  name: string;
  dialCode: string;
  flag?: string;
}

function getCountryName(countryCode: string, locale = "en"): string {
  try {
    const regionNames = new Intl.DisplayNames([locale], { type: "region" });
    return regionNames.of(countryCode) ?? countryCode;
  } catch {
    return countryCode;
  }
}

function getFlagEmoji(countryCode: string): string {
  const codePoints = countryCode
    .toUpperCase()
    .split("")
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

function getCountries(): Country[] {
  return COUNTRY_DATA.map(([iso2, dialCode]): Country => {
    const code = iso2.toUpperCase();
    return {
      code,
      name: getCountryName(code),
      dialCode: `+${dialCode}`,
      flag: getFlagEmoji(code),
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

function detectCountryFromNumber(
  value: string,
  countries: Country[],
  preferredCountry?: string,
): Country | undefined {
  if (!value?.startsWith("+")) return undefined;

  const digits = value.slice(1).replace(/\D/g, "");
  if (!digits) return undefined;

  const sorted = [...countries].sort(
    (a, b) => b.dialCode.length - a.dialCode.length,
  );

  const matches: Country[] = [];
  for (const country of sorted) {
    const dialCode = country.dialCode.slice(1);
    if (digits.startsWith(dialCode)) {
      matches.push(country);
    }
  }

  if (matches.length === 0) return undefined;

  const preferred = matches.find(
    (c) =>
      c.dialCode === matches[0]?.dialCode &&
      c.code === preferredCountry?.toUpperCase(),
  );
  if (preferred) return preferred;

  if (matches.length > 1 && matches[0]?.dialCode === "+1") {
    const usCountry = matches.find((c) => c.code === "US");
    if (usCountry) return usCountry;
  }

  return matches[0];
}

const NATIONAL_NUMBERS = new Map(
  COUNTRY_DATA.map(([iso2, , lengths, hasTrunkPrefix]) => [
    iso2.toUpperCase(),
    { lengths, hasTrunkPrefix },
  ]),
);

function getNationalPrefix(digits: string, country?: Country): string {
  if (!country) return "";

  const dialCode = country.dialCode.slice(1);

  if (dialCode.startsWith("1")) {
    // NANP area codes never start with 1, so a leading 1 is the country code.
    if (digits.startsWith("1")) return "";
    if (digits.length === 10 && digits.startsWith(dialCode.slice(1))) {
      return "1";
    }
  }

  const national = NATIONAL_NUMBERS.get(country.code.toUpperCase());
  if (
    national &&
    digits.startsWith(dialCode) &&
    national.lengths.includes(digits.length - dialCode.length) &&
    // A national number written with a trunk prefix starts with it instead.
    (national.hasTrunkPrefix || !national.lengths.includes(digits.length))
  ) {
    return "";
  }

  return dialCode;
}

function formatPhoneNumber(value: string, countries: Country[]): string {
  if (!value) return "";

  const normalized = value.startsWith("+") ? value : `+${value}`;

  const digits = normalized.slice(1).replace(/\D/g, "");
  if (!digits) return "+";

  const detected = detectCountryFromNumber(`+${digits}`, countries);
  const dialCodeLength = detected
    ? detected.dialCode.slice(1).length
    : Math.min(digits.length, 3);

  const countryCode = digits.slice(0, dialCodeLength);
  const rest = digits.slice(dialCodeLength);

  let formatted = `+${countryCode}`;

  if (rest) {
    formatted += " ";
    for (let i = 0; i < rest.length; i++) {
      if (i > 0 && i % 3 === 0) {
        formatted += " ";
      }
      formatted += rest[i];
    }
  }

  return formatted;
}

type RootElement = HTMLDivElement;

interface StoreState {
  value: string;
  country: string;
  open: boolean;
  startsWithPlus: boolean;
}

interface StoreContextValue {
  state: StoreState;
  setValue: (value: string) => void;
  setCountry: (country: string) => void;
  setOpen: (open: boolean) => void;
  setStartsWithPlus: (startsWithPlus: boolean) => void;
}

const StoreContext = React.createContext<StoreContextValue | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function usePhoneInput<T>(selector: (state: StoreState) => T): T {
  return selector(useStoreContext("usePhoneInput").state);
}

interface PhoneInputContextValue {
  rootId: string;
  countries: Country[];
  placeholder: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  showFlag: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
}

const PhoneInputContext = React.createContext<PhoneInputContextValue | null>(
  null,
);

function usePhoneInputContext(consumerName: string) {
  const context = React.useContext(PhoneInputContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface PhoneInputProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  defaultCountry?: string;
  country?: string;
  onCountryChange?: (country: string) => void;
  countries?: Country[];
  name?: string;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  showFlag?: boolean;
}

function PhoneInput({
  value: valueProp,
  defaultValue,
  defaultCountry,
  country: countryProp,
  onValueChange,
  onCountryChange,
  countries = getCountries(),
  name,
  placeholder = "Enter phone number",
  disabled,
  required,
  readOnly,
  invalid,
  showFlag = true,
  className,
  render,
  id,
  ref,
  ...props
}: PhoneInputProps) {
  const instanceId = React.useId();
  const rootId = id ?? instanceId;

  const inputRef = React.useRef<HTMLInputElement>(null);

  const [formTrigger, setFormTrigger] = React.useState<RootElement | null>(
    null,
  );
  const composedRef = useMergedRefs(ref, (node) => setFormTrigger(node));
  const isFormControl = formTrigger ? !!formTrigger.closest("form") : true;

  const [value, setValueState] = useControlled({
    controlled: valueProp,
    default: defaultValue ?? "",
    name: ROOT_NAME,
    state: "value",
  });
  const [country, setCountryState] = useControlled({
    controlled: countryProp,
    default: defaultCountry ?? "",
    name: ROOT_NAME,
    state: "country",
  });
  const [open, setOpen] = React.useState(false);
  const [startsWithPlus, setStartsWithPlus] = React.useState(() =>
    (valueProp ?? defaultValue ?? "").startsWith("+"),
  );

  const setValue = useStableCallback((nextValue: string) => {
    if (nextValue === value) return;
    onValueChange?.(nextValue);
    setValueState(nextValue);
  });

  const setCountry = useStableCallback((nextCountry: string) => {
    if (nextCountry === country) return;
    onCountryChange?.(nextCountry);
    setCountryState(nextCountry);
  });

  const storeContextValue = React.useMemo<StoreContextValue>(
    () => ({
      state: { value, country, open, startsWithPlus },
      setValue,
      setCountry,
      setOpen,
      setStartsWithPlus,
    }),
    [value, country, open, startsWithPlus, setValue, setCountry],
  );

  React.useEffect(() => {
    if (!value) return;

    const digits = value.slice(1).replace(/\D/g, "");
    const shouldDetect = startsWithPlus || digits.length >= 10;

    if (!shouldDetect) return;

    const detected = detectCountryFromNumber(value, countries, country);
    if (detected && detected.code !== country) {
      setCountry(detected.code);
    }
  }, [value, countries, country, setCountry, startsWithPlus]);

  const contextValue = React.useMemo<PhoneInputContextValue>(
    () => ({
      rootId,
      countries,
      placeholder,
      disabled,
      readOnly,
      required,
      invalid,
      showFlag,
      inputRef,
    }),
    [
      rootId,
      countries,
      placeholder,
      disabled,
      required,
      readOnly,
      invalid,
      showFlag,
    ],
  );

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        role: "group",
        id: rootId,
        ref: composedRef,
        className: cn("cn-phone-input", className),
      },
      props,
    ),
    render,
    state: {
      slot: "phone-input",
      disabled: disabled,
      invalid: invalid,
      readonly: readOnly,
    },
  });

  return (
    <StoreContext.Provider value={storeContextValue}>
      <PhoneInputContext.Provider value={contextValue}>
        {element}
        {isFormControl && (
          <VisuallyHiddenInput
            type="hidden"
            control={formTrigger}
            name={name}
            value={value}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
          />
        )}
      </PhoneInputContext.Provider>
    </StoreContext.Provider>
  );
}

interface PhoneInputCountrySelectProps
  extends
    React.ComponentProps<typeof Popover>,
    Pick<
      React.ComponentProps<typeof PopoverTrigger>,
      "disabled" | "className"
    > {}

function PhoneInputCountrySelect({
  disabled: disabledProp,
  className,
  children: _children,
  onOpenChange: onOpenChangeProp,
  ...props
}: PhoneInputCountrySelectProps) {
  const { countries, inputRef, disabled, showFlag } =
    usePhoneInputContext(COUNTRY_SELECT_NAME);
  const focusFrame = useAnimationFrame();
  const {
    state: { country, open },
    setCountry,
    setOpen,
  } = useStoreContext(COUNTRY_SELECT_NAME);
  const onOpenChangeRef = useValueAsRef(onOpenChangeProp);

  const isDisabled = disabledProp || disabled;

  const countryContext = countries.find((c) => c.code === country);

  const onOpenChange: NonNullable<PopoverPrimitive.Root.Props["onOpenChange"]> =
    React.useCallback(
      (open, eventDetails) => {
        setOpen(open);
        onOpenChangeRef.current?.(open, eventDetails);
      },
      [setOpen, onOpenChangeRef],
    );

  return (
    <Popover open={open} onOpenChange={onOpenChange} {...props}>
      <PopoverTrigger
        data-slot="phone-input-country-select"
        disabled={isDisabled}
        className={cn("cn-phone-input-country-select", className)}
      >
        {!countryContext ? (
          <div className="cn-phone-input-country-select-2" />
        ) : (
          showFlag &&
          countryContext.flag && (
            <div className="cn-phone-input-country-select-3">
              {countryContext.flag}
            </div>
          )
        )}
        <IconPlaceholder
          lucide="ChevronDown"
          tabler="IconChevronDown"
          hugeicons="ArrowDown01Icon"
          phosphor="CaretDownIcon"
          remixicon="RiArrowDownSLine"
          className="cn-phone-input-country-select-4"
        />
      </PopoverTrigger>
      <PopoverContent className="cn-phone-input-country-select-5" align="start">
        <Command>
          <CommandInput placeholder="Search country..." />
          <CommandList>
            <CommandEmpty>No country found.</CommandEmpty>
            <CommandGroup>
              {countries.map((c) => (
                <CommandItem
                  key={c.code}
                  value={`${c.name} ${c.dialCode} ${c.code}`}
                  onSelect={() => {
                    setCountry(c.code);
                    setOpen(false);
                    focusFrame.request(() => {
                      inputRef.current?.focus();
                    });
                  }}
                >
                  {showFlag && c.flag && (
                    <span className="cn-phone-input-country-select-6">
                      {c.flag}
                    </span>
                  )}
                  <span className="cn-phone-input-country-select-7">
                    {c.name}
                  </span>
                  <span className="cn-phone-input-country-select-8">
                    {c.dialCode}
                  </span>
                  <IconPlaceholder
                    lucide="Check"
                    tabler="IconCheck"
                    hugeicons="Tick02Icon"
                    phosphor="CheckIcon"
                    remixicon="RiCheckLine"
                    className={cn(
                      "cn-phone-input-country-select-9",
                      country === c.code ? "opacity-100" : "opacity-0",
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function PhoneInputField({
  onChange: onChangeProp,
  className,
  disabled: disabledProp,
  readOnly: readOnlyProp,
  required: requiredProp,
  ref,
  ...props
}: React.ComponentProps<"input">) {
  const {
    inputRef,
    disabled,
    invalid,
    readOnly,
    required,
    placeholder,
    countries,
  } = usePhoneInputContext(FIELD_NAME);
  const {
    state: { value, country },
    setValue,
    setStartsWithPlus,
  } = useStoreContext(FIELD_NAME);

  const composedRef = useMergedRefs(ref, inputRef);
  const nationalPrefixRef = React.useRef({ country: "", prefix: "" });

  const onChangeRef = useValueAsRef(onChangeProp);

  const isDisabled = disabledProp || disabled;
  const isReadOnly = readOnlyProp || readOnly;
  const isRequired = requiredProp || required;

  const onChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (isDisabled || isReadOnly) return;

      onChangeRef.current?.(event);
      if (event.defaultPrevented) return;

      const inputValue = event.target.value;

      const startsWithPlus = inputValue.startsWith("+");
      const digits = inputValue.replace(/\D/g, "");
      const { prefix } = nationalPrefixRef.current;
      const hasNationalPrefix =
        startsWithPlus &&
        !!prefix &&
        nationalPrefixRef.current.country === country &&
        value.startsWith(`+${prefix}`) &&
        digits.startsWith(prefix);
      const isNational =
        hasNationalPrefix ||
        (!startsWithPlus && !!digits && digits !== value.slice(1));
      const nationalDigits = hasNationalPrefix
        ? digits.slice(prefix.length)
        : digits;

      let newValue: string;
      if (isNational && nationalDigits) {
        const nextPrefix = getNationalPrefix(
          nationalDigits,
          countries.find((c) => c.code === country.toUpperCase()),
        );
        nationalPrefixRef.current = { country, prefix: nextPrefix };
        newValue = `+${nextPrefix}${nationalDigits}`;
      } else if (isNational) {
        newValue = `+${prefix}`;
      } else {
        nationalPrefixRef.current = { country: "", prefix: "" };
        newValue = digits ? `+${digits}` : startsWithPlus ? "+" : "";
      }
      setStartsWithPlus(startsWithPlus && !isNational);
      setValue(newValue);
    },
    [
      setValue,
      setStartsWithPlus,
      onChangeRef,
      isDisabled,
      isReadOnly,
      countries,
      country,
      value,
    ],
  );

  const displayValue = React.useMemo(() => {
    return formatPhoneNumber(value, countries);
  }, [value, countries]);

  return (
    <Input
      type="tel"
      inputMode="tel"
      aria-required={isRequired}
      aria-invalid={invalid}
      data-slot="phone-input-field"
      disabled={isDisabled}
      readOnly={isReadOnly}
      required={isRequired}
      {...props}
      ref={composedRef}
      className={cn("cn-phone-input-field", className)}
      placeholder={placeholder}
      value={displayValue}
      onChange={onChange}
    />
  );
}

export {
  PhoneInput,
  PhoneInputCountrySelect,
  PhoneInputField,
  type PhoneInputProps,
  usePhoneInput,
};
