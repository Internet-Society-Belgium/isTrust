// isTrust's logo: the brand, so not in kit.
export function IconIsTrust(props: { size?: "md" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size === "md" ? "2em" : "1em"}
      height={props.size === "md" ? "2em" : "1em"}
      viewBox="0 0 135.467 135.467"
      data-copyright="Icon from isTrust - https://github.com/Internet-Society-Belgium/isTrust/blob/v2/LICENSE.md"
    >
      <path
        fill="none"
        stroke="#07f"
        stroke-width="21.167"
        d="M24.647 29.997c16.995-18.288 66.205-18.288 86.204 0 7.502 54.08-21.446 71.45-43.102 87.685-21.765-16.236-50.713-33.604-43.102-87.685Z"
      />
    </svg>
  );
}
