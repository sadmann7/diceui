"use client";

import { useAnimationFrame } from "@base-ui/utils/useAnimationFrame";
import { useControlled } from "@base-ui/utils/useControlled";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useStableCallback } from "@base-ui/utils/useStableCallback";
import { useValueAsRef } from "@base-ui/utils/useValueAsRef";
import {
  mergeProps,
  renderElement,
  type RenderProp,
} from "@ui-sdk/react/primitive";
import { cn } from "cn";
import * as React from "react";

import { VisuallyHiddenInput } from "@/registry/bases/ui-sdk/components/visually-hidden-input";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/registry/bases/ui-sdk/ui/command";
import { Input } from "@/registry/bases/ui-sdk/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/bases/ui-sdk/ui/popover";
import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const ROOT_NAME = "PhoneInput";
const COUNTRY_SELECT_NAME = "PhoneInputCountrySelect";
const FIELD_NAME = "PhoneInputField";

/**
 * @see https://github.com/mukeshsoni/country-telephone-data/blob/master/country_telephone_data.js
 * @see https://github.com/catamphetamine/libphonenumber-js/blob/master/metadata.max.json
 * @format [iso2, dialCode, nationalLengths, trunkPrefix]
 */
const COUNTRY_DATA: [string, string, number[], string][] = [
  ["af", "93", [9], "0"],
  ["ax", "358", [6, 7, 8, 9, 10], "0"],
  ["al", "355", [8, 9], "0"],
  ["dz", "213", [8, 9], "0"],
  ["as", "1684", [7], ""],
  ["ad", "376", [6, 9], ""],
  ["ao", "244", [9], ""],
  ["ai", "1264", [7], ""],
  ["ag", "1268", [7], ""],
  ["ar", "54", [10, 11], "0"],
  ["am", "374", [8], "0"],
  ["aw", "297", [7], ""],
  ["au", "61", [9], "0"],
  ["at", "43", [4, 5, 6, 7, 8, 9, 10, 11, 12, 13], "0"],
  ["az", "994", [9], "0"],
  ["bs", "1242", [7], ""],
  ["bh", "973", [8], ""],
  ["bd", "880", [6, 7, 8, 9, 10], "0"],
  ["bb", "1246", [7], ""],
  ["by", "375", [9], "8"],
  ["be", "32", [8, 9], "0"],
  ["bz", "501", [7], ""],
  ["bj", "229", [8, 10], ""],
  ["bm", "1441", [7], ""],
  ["bt", "975", [7, 8], ""],
  ["bo", "591", [8], "0"],
  ["ba", "387", [8, 9], "0"],
  ["bw", "267", [7, 8], ""],
  ["br", "55", [10, 11], "0"],
  ["io", "246", [7], ""],
  ["vg", "1284", [7], ""],
  ["bn", "673", [7], ""],
  ["bg", "359", [6, 7, 8, 9], "0"],
  ["bf", "226", [8], ""],
  ["bi", "257", [8], ""],
  ["kh", "855", [8, 9], "0"],
  ["cm", "237", [9], ""],
  ["ca", "1", [10], ""],
  ["cv", "238", [7], ""],
  ["bq", "599", [7], ""],
  ["ky", "1345", [7], ""],
  ["cf", "236", [8], ""],
  ["td", "235", [8], ""],
  ["cl", "56", [9], ""],
  ["cn", "86", [7, 8, 9, 10, 11], "0"],
  ["co", "57", [8, 10], "0"],
  ["km", "269", [7], ""],
  ["cd", "243", [7, 8, 9, 10], "0"],
  ["cg", "242", [9], ""],
  ["ck", "682", [5], ""],
  ["cr", "506", [8], ""],
  ["ci", "225", [10], ""],
  ["hr", "385", [8, 9], "0"],
  ["cu", "53", [6, 7, 8, 10], "0"],
  ["cw", "599", [7, 8], ""],
  ["cy", "357", [8], ""],
  ["cz", "420", [9], ""],
  ["dk", "45", [8], ""],
  ["dj", "253", [8], ""],
  ["dm", "1767", [7], ""],
  ["do", "1", [10], ""],
  ["ec", "593", [8, 9], "0"],
  ["eg", "20", [8, 9, 10], "0"],
  ["sv", "503", [8], ""],
  ["gq", "240", [9], ""],
  ["er", "291", [7], "0"],
  ["ee", "372", [7, 8], ""],
  ["et", "251", [9], "0"],
  ["fk", "500", [5], ""],
  ["fo", "298", [6], ""],
  ["fj", "679", [7], ""],
  ["fi", "358", [5, 6, 7, 8, 9, 10], "0"],
  ["fr", "33", [9], "0"],
  ["gf", "594", [9], "0"],
  ["pf", "689", [8], ""],
  ["ga", "241", [7, 8], ""],
  ["gm", "220", [7], ""],
  ["ge", "995", [9], "0"],
  ["de", "49", [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], "0"],
  ["gh", "233", [9], "0"],
  ["gi", "350", [8], ""],
  ["gr", "30", [10], ""],
  ["gl", "299", [6], ""],
  ["gd", "1473", [7], ""],
  ["gp", "590", [9], "0"],
  ["gu", "1671", [7], ""],
  ["gt", "502", [8], ""],
  ["gg", "44", [10], "0"],
  ["gn", "224", [8, 9], ""],
  ["gw", "245", [9], ""],
  ["gy", "592", [7], ""],
  ["ht", "509", [8], ""],
  ["hn", "504", [8], ""],
  ["hk", "852", [8], ""],
  ["hu", "36", [8, 9], "06"],
  ["is", "354", [7, 9], ""],
  ["in", "91", [10], "0"],
  ["id", "62", [7, 8, 9, 10, 11, 12], "0"],
  ["ir", "98", [6, 7, 10], "0"],
  ["iq", "964", [8, 9, 10], "0"],
  ["ie", "353", [7, 8, 9, 10], "0"],
  ["im", "44", [10], "0"],
  ["il", "972", [8, 9, 11, 12], "0"],
  ["it", "39", [6, 7, 8, 9, 10, 11], ""],
  ["jm", "1876", [7], ""],
  ["jp", "81", [9, 10], "0"],
  ["je", "44", [10], "0"],
  ["jo", "962", [8, 9], "0"],
  ["kz", "7", [10], "8"],
  ["ke", "254", [7, 8, 9], "0"],
  ["ki", "686", [5, 8], "0"],
  ["xk", "383", [8, 9, 10, 11, 12], "0"],
  ["kw", "965", [8], ""],
  ["kg", "996", [9], "0"],
  ["la", "856", [8, 10], "0"],
  ["lv", "371", [8], ""],
  ["lb", "961", [7, 8], "0"],
  ["ls", "266", [8], ""],
  ["lr", "231", [7, 8, 9], "0"],
  ["ly", "218", [9], "0"],
  ["li", "423", [7, 9], "0"],
  ["lt", "370", [8], "0"],
  ["lu", "352", [4, 5, 6, 7, 8, 9, 10, 11], ""],
  ["mo", "853", [8], ""],
  ["mk", "389", [8], "0"],
  ["mg", "261", [9], "0"],
  ["mw", "265", [7, 9], "0"],
  ["my", "60", [8, 9, 10], "0"],
  ["mv", "960", [7], ""],
  ["ml", "223", [8], ""],
  ["mt", "356", [8], ""],
  ["mh", "692", [7], "1"],
  ["mq", "596", [9], "0"],
  ["mr", "222", [8], ""],
  ["mu", "230", [7, 8], ""],
  ["mx", "52", [10], ""],
  ["fm", "691", [7], ""],
  ["md", "373", [8], "0"],
  ["mc", "377", [8, 9], "0"],
  ["mn", "976", [8, 9, 10], "0"],
  ["me", "382", [8], "0"],
  ["ms", "1664", [7], ""],
  ["ma", "212", [9], "0"],
  ["mz", "258", [8, 9], ""],
  ["mm", "95", [6, 7, 8, 9, 10], "0"],
  ["na", "264", [8, 9], "0"],
  ["nr", "674", [7], ""],
  ["np", "977", [8, 10], "0"],
  ["nl", "31", [9, 11], "0"],
  ["nc", "687", [6], ""],
  ["nz", "64", [8, 9, 10], "0"],
  ["ni", "505", [8], ""],
  ["ne", "227", [8], ""],
  ["ng", "234", [8, 10], "0"],
  ["nu", "683", [4, 7], ""],
  ["nf", "672", [6], ""],
  ["kp", "850", [8, 10], "0"],
  ["mp", "1670", [7], ""],
  ["no", "47", [8], ""],
  ["om", "968", [8], ""],
  ["pk", "92", [9, 10], "0"],
  ["pw", "680", [7], ""],
  ["ps", "970", [8, 9], "0"],
  ["pa", "507", [7, 8], ""],
  ["pg", "675", [7, 8], ""],
  ["py", "595", [7, 8, 9], "0"],
  ["pe", "51", [8, 9], "0"],
  ["ph", "63", [6, 8, 9, 10], "0"],
  ["pl", "48", [7, 9], ""],
  ["pt", "351", [9], ""],
  ["pr", "1", [10], ""],
  ["qa", "974", [8], ""],
  ["re", "262", [9], "0"],
  ["ro", "40", [6, 9], "0"],
  ["ru", "7", [10], "8"],
  ["rw", "250", [8, 9], "0"],
  ["bl", "590", [9], "0"],
  ["sh", "290", [4, 5], ""],
  ["kn", "1869", [7], ""],
  ["lc", "1758", [7], ""],
  ["mf", "590", [9], "0"],
  ["pm", "508", [6, 9], "0"],
  ["vc", "1784", [7], ""],
  ["ws", "685", [5, 6, 7, 10], ""],
  ["sm", "378", [8, 10], ""],
  ["st", "239", [7], ""],
  ["sa", "966", [9], "0"],
  ["sn", "221", [9], ""],
  ["rs", "381", [7, 8, 9, 10, 11, 12], "0"],
  ["sc", "248", [7], ""],
  ["sl", "232", [8], "0"],
  ["sg", "65", [8], ""],
  ["sx", "1721", [7], ""],
  ["sk", "421", [6, 7, 9], "0"],
  ["si", "386", [8], "0"],
  ["sb", "677", [5, 7], ""],
  ["so", "252", [6, 7, 8, 9], "0"],
  ["za", "27", [5, 6, 7, 8, 9], "0"],
  ["kr", "82", [5, 6, 8, 9, 10], "0"],
  ["ss", "211", [9], "0"],
  ["es", "34", [9], ""],
  ["lk", "94", [9], "0"],
  ["sd", "249", [9], "0"],
  ["sr", "597", [6, 7], ""],
  ["sz", "268", [8], ""],
  ["se", "46", [7, 8, 9], "0"],
  ["ch", "41", [9], "0"],
  ["sy", "963", [8, 9], "0"],
  ["tw", "886", [8, 9], "0"],
  ["tj", "992", [9], ""],
  ["tz", "255", [9], "0"],
  ["th", "66", [8, 9], "0"],
  ["tl", "670", [7, 8], ""],
  ["tg", "228", [8], ""],
  ["tk", "690", [4, 5, 6, 7], ""],
  ["to", "676", [5, 7], ""],
  ["tt", "1868", [7], ""],
  ["tn", "216", [8], ""],
  ["tr", "90", [10], "0"],
  ["tm", "993", [8], "8"],
  ["tc", "1649", [7], ""],
  ["tv", "688", [5, 6, 7], ""],
  ["vi", "1340", [7], ""],
  ["ug", "256", [9], "0"],
  ["ua", "380", [9], "0"],
  ["ae", "971", [8, 9], "0"],
  ["gb", "44", [9, 10], "0"],
  ["us", "1", [10], ""],
  ["uy", "598", [8], "0"],
  ["uz", "998", [9], ""],
  ["vu", "678", [5, 7], ""],
  ["va", "39", [6, 7, 8, 9, 10, 11], ""],
  ["ve", "58", [10], "0"],
  ["vn", "84", [9, 10], "0"],
  ["wf", "681", [6], ""],
  ["eh", "212", [9], "0"],
  ["ye", "967", [7, 8, 9], "0"],
  ["zm", "260", [9], "0"],
  ["zw", "263", [5, 6, 7, 8, 9, 10], "0"],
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

const DEFAULT_COUNTRIES = getCountries();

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
  COUNTRY_DATA.map(([iso2, , lengths, trunkPrefix]) => [
    iso2.toUpperCase(),
    { lengths, trunkPrefix },
  ]),
);

function parseNationalNumber(
  digits: string,
  country?: Country,
): { prefix: string; trunkPrefix: string; number: string } {
  const result = { prefix: "", trunkPrefix: "", number: digits };
  if (!country) return result;

  const dialCode = country.dialCode.slice(1);

  if (dialCode.startsWith("1")) {
    // NANP area codes never start with 1, so a leading 1 is the country code.
    if (digits.startsWith("1")) return result;
    if (digits.length === 10 && digits.startsWith(dialCode.slice(1))) {
      return { ...result, prefix: "1" };
    }
  }

  const national = NATIONAL_NUMBERS.get(country.code.toUpperCase());
  if (national) {
    const { lengths, trunkPrefix } = national;
    if (
      trunkPrefix &&
      digits.startsWith(trunkPrefix) &&
      lengths.includes(digits.length - trunkPrefix.length)
    ) {
      return {
        prefix: dialCode,
        trunkPrefix,
        number: digits.slice(trunkPrefix.length),
      };
    }
    if (
      digits.startsWith(dialCode) &&
      lengths.includes(digits.length - dialCode.length) &&
      // Where national numbers are written with a trunk prefix, digits
      // without it that start with the dial code are a full number.
      (!!trunkPrefix || !lengths.includes(digits.length))
    ) {
      return result;
    }
  }

  return { ...result, prefix: dialCode };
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

interface PhoneInputProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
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
  countries = DEFAULT_COUNTRIES,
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

  const [initialValue] = React.useState(valueProp ?? defaultValue ?? "");
  const [initialCountry] = React.useState(countryProp ?? defaultCountry ?? "");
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

  function onFormReset() {
    setValue(initialValue);
    setCountry(
      detectCountryFromNumber(initialValue, countries, initialCountry)?.code ??
        initialCountry,
    );
    setStartsWithPlus(initialValue.startsWith("+"));
  }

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

  const element = renderElement(
    "div",
    mergeProps(
      {
        role: "group",
        "data-slot": "phone-input",
        "data-disabled": disabled ? "" : undefined,
        "data-invalid": invalid ? "" : undefined,
        "data-readonly": readOnly ? "" : undefined,
        id: rootId,
        ref: composedRef,
        className: cn("cn-phone-input", className),
      },
      props,
    ),
    render,
  );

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
            onReset={onFormReset}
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
      "disabled" | "className" | "aria-label"
    > {}

function getCountryScore(country: Country, query: string) {
  const name = country.name.toLowerCase();
  const code = country.code.toLowerCase();
  const dialCode = country.dialCode.toLowerCase();
  const dialDigits = dialCode.replace(/^\+/, "");
  if (code === query || dialCode === query || dialDigits === query) return 5;
  if (name === query) return 4;
  if (
    name.startsWith(query) ||
    dialCode.startsWith(query) ||
    dialDigits.startsWith(query)
  ) {
    return 3;
  }
  if (name.split(/[\s-]+/).some((word) => word.startsWith(query))) return 2;

  const text = `${name} ${dialCode} ${code}`;
  if (text.includes(query)) return 1;

  let index = 0;
  for (const char of text) {
    if (char === query[index]) index++;
    if (index === query.length) return 0.5;
  }
  return 0;
}

function rankCountries(countries: Country[], query: string) {
  const search = query.trim().toLowerCase();
  if (!search) return countries;
  return countries
    .map((country) => ({ country, score: getCountryScore(country, search) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ country }) => country);
}

function PhoneInputCountrySelect({
  disabled: disabledProp,
  className,
  "aria-label": ariaLabel,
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

  const [query, setQuery] = React.useState("");
  const [prevOpen, setPrevOpen] = React.useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setQuery("");
  }

  const rankedCountries = rankCountries(countries, query);

  const onOpenChange: NonNullable<
    React.ComponentProps<typeof Popover>["onOpenChange"]
  > = React.useCallback(
    (open, eventDetails) => {
      setOpen(open);
      onOpenChangeRef.current?.(open, eventDetails);
    },
    [setOpen, onOpenChangeRef],
  );

  return (
    <Popover open={open} onOpenChange={onOpenChange} {...props}>
      <PopoverTrigger
        aria-label={
          ariaLabel ??
          (countryContext
            ? `Country: ${countryContext.name}`
            : "Select a country")
        }
        render={(props) => (
          <button {...props} data-slot="phone-input-country-select" />
        )}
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
        <Command query={query} onQueryChange={setQuery} filter={false}>
          <CommandInput placeholder="Search country..." />
          <CommandEmpty>No country found.</CommandEmpty>
          <CommandList>
            <CommandGroup>
              {rankedCountries.map((c) => (
                <CommandItem
                  key={c.code}
                  value={c.code}
                  label={c.name}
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
  defaultValue: _defaultValue,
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
  const nationalPrefixRef = React.useRef({
    country: "",
    prefix: "",
    trunkPrefix: "",
  });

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
      const { prefix, trunkPrefix } = nationalPrefixRef.current;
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
        ? `${trunkPrefix}${digits.slice(prefix.length)}`
        : digits;

      let newValue: string;
      if (isNational && nationalDigits) {
        const national = parseNationalNumber(
          nationalDigits,
          countries.find((c) => c.code === country.toUpperCase()),
        );
        nationalPrefixRef.current = {
          country,
          prefix: national.prefix,
          trunkPrefix: national.trunkPrefix,
        };
        newValue = `+${national.prefix}${national.number}`;
      } else if (isNational) {
        newValue = `+${prefix}`;
      } else {
        nationalPrefixRef.current = {
          country: "",
          prefix: "",
          trunkPrefix: "",
        };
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
      render={(inputProps) => (
        <input {...inputProps} data-slot="phone-input-field" />
      )}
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
