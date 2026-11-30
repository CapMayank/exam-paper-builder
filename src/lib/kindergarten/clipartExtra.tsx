import React from "react";
import type { ClipartItem } from "./types";

type Category = ClipartItem["category"];

/** Same outline style as the original library: stroke only, currentColor, width 3, round caps. */
function mk(
  id: string,
  name: string,
  category: Category,
  tags: string[],
  svgViewBox: string,
  body: React.ReactNode,
): ClipartItem {
  return {
    id,
    name,
    category,
    tags,
    svgViewBox,
    renderSvg: (size = 64, className = "") => (
      <svg
        width={size}
        height={size}
        viewBox={svgViewBox}
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      >
        {body}
      </svg>
    ),
  };
}

const V = "0 0 100 100";

export const EXTRA_CLIPART: ClipartItem[] = [
  // ================= SHAPES =================
  mk("circle", "Circle", "shapes", ["circle", "round", "shape", "c"], V, <circle cx="50" cy="50" r="40" />),
  mk("square", "Square", "shapes", ["square", "shape", "four sides", "s"], V, <rect x="15" y="15" width="70" height="70" />),
  mk("rectangle", "Rectangle", "shapes", ["rectangle", "shape", "four sides", "r"], "0 0 100 80", <rect x="8" y="14" width="84" height="52" />),
  mk("triangle", "Triangle", "shapes", ["triangle", "shape", "three sides", "t"], V, <polygon points="50,12 90,85 10,85" />),
  mk("oval", "Oval", "shapes", ["oval", "ellipse", "egg", "shape", "o"], "0 0 100 80", <ellipse cx="50" cy="40" rx="42" ry="28" />),
  mk(
    "crescent",
    "Crescent",
    "shapes",
    ["crescent", "moon", "shape", "half moon"],
    V,
    <path d="M62 12 C30 14 14 40 20 62 C28 88 62 94 84 74 C56 78 38 56 46 32 C50 22 56 16 62 12 Z" />,
  ),
  mk("hexagon", "Hexagon", "shapes", ["hexagon", "shape", "six sides", "h"], V, <polygon points="50,10 85,30 85,70 50,90 15,70 15,30" />),
  mk("pentagon", "Pentagon", "shapes", ["pentagon", "shape", "five sides", "p"], V, <polygon points="50,10 90,40 75,86 25,86 10,40" />),
  mk("diamond", "Diamond", "shapes", ["diamond", "rhombus", "shape", "d"], V, <polygon points="50,8 82,50 50,92 18,50" />),
  mk(
    "heart",
    "Heart",
    "shapes",
    ["heart", "love", "shape", "h"],
    V,
    <path d="M50 86 C14 58 10 36 22 24 C34 14 46 22 50 32 C54 22 66 14 78 24 C90 36 86 58 50 86 Z" />,
  ),
  mk(
    "cone",
    "Cone",
    "shapes",
    ["cone", "3d", "solid", "shape", "c"],
    V,
    <>
      <path d="M50 10 L16 78 M50 10 L84 78" />
      <ellipse cx="50" cy="78" rx="34" ry="12" />
    </>,
  ),
  mk(
    "cylinder",
    "Cylinder",
    "shapes",
    ["cylinder", "3d", "solid", "shape", "tin", "can"],
    V,
    <>
      <ellipse cx="50" cy="22" rx="32" ry="11" />
      <path d="M18 22 L18 76 C18 92 82 92 82 76 L82 22" />
    </>,
  ),
  mk(
    "cube",
    "Cube",
    "shapes",
    ["cube", "3d", "solid", "shape", "box", "dice"],
    V,
    <>
      <polygon points="50,10 86,28 86,70 50,90 14,70 14,28" />
      <path d="M14 28 L50 46 L86 28 M50 46 L50 90" />
    </>,
  ),
  mk(
    "sphere",
    "Sphere",
    "shapes",
    ["sphere", "3d", "solid", "shape", "globe", "ball"],
    V,
    <>
      <circle cx="50" cy="50" r="40" />
      <path d="M12 50 C12 66 88 66 88 50" strokeWidth="2" />
      <path d="M26 28 C34 18 44 14 54 14" strokeWidth="2" />
    </>,
  ),

  // ================= FRUITS & VEG =================
  mk(
    "banana",
    "Banana",
    "fruits",
    ["banana", "fruit", "yellow", "b"],
    V,
    <>
      <path d="M20 22 C22 62 46 84 84 78 C86 72 84 68 80 68 C56 70 42 54 38 20 Z" />
      <path d="M20 22 L38 20 M24 14 L20 22 M34 14 L38 20" />
    </>,
  ),
  mk(
    "orange",
    "Orange",
    "fruits",
    ["orange", "fruit", "citrus", "o"],
    V,
    <>
      <circle cx="50" cy="56" r="34" />
      <path d="M50 22 L50 12" />
      <path d="M50 18 C60 8 74 10 76 14 C68 22 56 22 50 18 Z" />
    </>,
  ),
  mk(
    "strawberry",
    "Strawberry",
    "fruits",
    ["strawberry", "fruit", "berry", "red", "s"],
    V,
    <>
      <path d="M18 34 C18 28 82 28 82 34 C82 62 62 90 50 90 C38 90 18 62 18 34 Z" />
      <path d="M30 28 L38 14 L50 22 L62 14 L70 28" />
      <circle cx="38" cy="46" r="1.5" fill="currentColor" />
      <circle cx="56" cy="44" r="1.5" fill="currentColor" />
      <circle cx="46" cy="60" r="1.5" fill="currentColor" />
      <circle cx="64" cy="58" r="1.5" fill="currentColor" />
      <circle cx="50" cy="74" r="1.5" fill="currentColor" />
    </>,
  ),
  mk(
    "pineapple",
    "Pineapple",
    "fruits",
    ["pineapple", "fruit", "tropical", "p"],
    V,
    <>
      <path d="M50 38 L38 8 M50 38 L50 4 M50 38 L62 8 M50 38 L28 18 M50 38 L72 18" />
      <ellipse cx="50" cy="66" rx="24" ry="28" />
      <path d="M32 50 L68 84 M68 50 L32 84 M40 42 L60 90 M60 42 L40 90" strokeWidth="2" />
    </>,
  ),
  mk(
    "watermelon",
    "Watermelon",
    "fruits",
    ["watermelon", "fruit", "slice", "summer", "w"],
    "0 0 100 70",
    <>
      <path d="M8 12 L92 12 C90 52 70 66 50 66 C30 66 10 52 8 12 Z" />
      <path d="M16 12 C18 44 34 56 50 56 C66 56 82 44 84 12" strokeWidth="2" />
      <circle cx="36" cy="26" r="2" fill="currentColor" />
      <circle cx="50" cy="34" r="2" fill="currentColor" />
      <circle cx="64" cy="26" r="2" fill="currentColor" />
    </>,
  ),
  mk(
    "pear",
    "Pear",
    "fruits",
    ["pear", "fruit", "green", "p"],
    V,
    <>
      <path d="M50 24 C40 24 40 38 34 48 C20 62 24 88 50 88 C76 88 80 62 66 48 C60 38 60 24 50 24 Z" />
      <path d="M50 24 C50 16 54 12 58 10" />
      <path d="M54 16 C62 10 70 14 72 18 C66 22 58 22 54 16 Z" />
    </>,
  ),
  mk(
    "cherry",
    "Cherries",
    "fruits",
    ["cherry", "cherries", "fruit", "red", "c"],
    V,
    <>
      <circle cx="30" cy="72" r="14" />
      <circle cx="70" cy="68" r="14" />
      <path d="M30 58 C34 40 44 24 56 14 M70 54 C68 40 62 26 56 14" />
      <path d="M56 14 C66 8 78 12 80 18 C72 22 62 20 56 14 Z" />
    </>,
  ),
  mk(
    "carrot",
    "Carrot",
    "fruits",
    ["carrot", "vegetable", "veg", "orange", "c"],
    V,
    <>
      <path d="M62 34 C70 38 78 46 78 46 L24 90 C20 82 24 62 44 40 C50 34 56 32 62 34 Z" />
      <path d="M44 56 L52 60 M36 70 L44 74" strokeWidth="2" />
      <path d="M64 34 C66 22 72 14 78 10 M70 40 C80 36 88 36 92 38 M62 30 C58 20 56 14 52 10" />
    </>,
  ),
  mk(
    "tomato",
    "Tomato",
    "fruits",
    ["tomato", "vegetable", "veg", "red", "t"],
    V,
    <>
      <path d="M50 24 C20 18 10 46 16 64 C22 84 40 90 50 90 C60 90 78 84 84 64 C90 46 80 18 50 24 Z" />
      <path d="M50 24 L38 16 M50 24 L50 12 M50 24 L62 16 M50 24 L34 28 M50 24 L66 28" />
    </>,
  ),
  mk(
    "brinjal",
    "Brinjal",
    "fruits",
    ["brinjal", "eggplant", "baingan", "vegetable", "veg", "b"],
    V,
    <>
      <path d="M30 28 C22 40 18 64 30 80 C42 94 62 84 74 66 C82 54 78 44 70 44 C60 44 52 36 48 26 Z" />
      <path d="M30 28 C34 22 44 20 48 26 C44 30 38 32 30 28 Z" />
      <path d="M40 22 C42 14 46 10 50 8" />
    </>,
  ),
  mk(
    "ice-cream",
    "Ice Cream Cone",
    "fruits",
    ["ice cream", "icecream", "cone", "sweet", "summer", "treat", "kulfi"],
    V,
    <>
      <path d="M26 46 L74 46 L50 92 Z" />
      <path d="M32 58 L62 64 M68 58 L38 72" strokeWidth="2" />
      <path d="M24 46 C14 46 14 32 24 30 C24 16 40 10 50 16 C60 10 76 16 76 30 C86 32 86 46 76 46 Z" />
    </>,
  ),
  mk(
    "cake",
    "Cake",
    "fruits",
    ["cake", "birthday", "party", "sweet", "treat", "c"],
    V,
    <>
      <rect x="14" y="48" width="72" height="38" rx="3" />
      <path d="M14 62 C24 72 34 56 44 66 C54 76 64 56 74 66 C80 70 84 64 86 62" />
      <path d="M32 48 L32 34 M50 48 L50 34 M68 48 L68 34" />
      <path d="M32 28 C28 24 32 20 32 20 C34 22 36 26 32 28 Z M50 28 C46 24 50 20 50 20 C52 22 54 26 50 28 Z M68 28 C64 24 68 20 68 20 C70 22 72 26 68 28 Z" />
    </>,
  ),

  // ================= ANIMALS (birds, insects, more) =================
  mk(
    "parrot",
    "Parrot",
    "animals",
    ["parrot", "bird", "tota", "green", "p"],
    V,
    <>
      <path d="M52 12 C34 12 28 30 36 42 C30 58 32 76 42 86 L46 94 L52 86 L56 94 L60 84 C72 76 76 56 70 40 C74 24 66 12 52 12 Z" />
      <path d="M36 28 C26 28 24 38 30 42 C34 40 38 36 36 28 Z" />
      <circle cx="48" cy="26" r="2.5" fill="currentColor" />
      <path d="M52 56 C60 52 66 58 62 70 C58 74 52 66 52 56 Z" />
    </>,
  ),
  mk(
    "hen",
    "Hen",
    "animals",
    ["hen", "chicken", "bird", "farm", "murgi", "h"],
    V,
    <>
      <path d="M22 34 C18 42 26 50 38 46 L44 36" />
      <path d="M40 30 C38 18 46 12 54 20 C58 14 66 18 62 28 C58 44 62 52 70 60 C80 70 76 88 56 90 L38 90 C24 88 20 74 28 62 C34 52 40 44 40 30 Z" />
      <circle cx="48" cy="28" r="2.5" fill="currentColor" />
      <path d="M28 62 C40 56 52 64 58 74" strokeWidth="2.5" />
      <path d="M44 90 L44 96 M54 90 L54 96" />
    </>,
  ),
  mk(
    "owl",
    "Owl",
    "animals",
    ["owl", "bird", "night", "o"],
    V,
    <>
      <path d="M24 30 L22 12 L38 22 C46 20 54 20 62 22 L78 12 L76 30 C84 44 82 70 70 84 C62 92 38 92 30 84 C18 70 16 44 24 30 Z" />
      <circle cx="38" cy="40" r="10" />
      <circle cx="62" cy="40" r="10" />
      <circle cx="38" cy="40" r="3" fill="currentColor" />
      <circle cx="62" cy="40" r="3" fill="currentColor" />
      <polygon points="46,50 54,50 50,58" />
      <path d="M36 70 C42 66 46 74 50 78 C54 74 58 66 64 70" strokeWidth="2" />
    </>,
  ),
  mk(
    "ant",
    "Ant",
    "animals",
    ["ant", "insect", "bug", "tiny", "a"],
    "0 0 110 80",
    <>
      <circle cx="26" cy="32" r="12" />
      <ellipse cx="54" cy="38" rx="11" ry="9" />
      <ellipse cx="86" cy="38" rx="18" ry="14" />
      <path d="M18 24 C14 14 10 12 6 12 M32 24 C34 14 38 10 42 10" />
      <path d="M48 46 L40 70 M54 48 L54 72 M60 46 L68 70" />
      <circle cx="22" cy="30" r="1.8" fill="currentColor" />
    </>,
  ),
  mk(
    "bee",
    "Bee",
    "animals",
    ["bee", "insect", "honey", "buzz", "b"],
    V,
    <>
      <ellipse cx="50" cy="58" rx="24" ry="20" />
      <path d="M42 40 L42 76 M58 40 L58 76" />
      <circle cx="26" cy="54" r="2" fill="currentColor" />
      <path d="M74 56 L90 56" />
      <path d="M38 42 C28 16 50 12 48 40 M54 40 C58 12 78 18 62 42" />
      <path d="M22 50 C16 44 14 38 18 34" strokeWidth="2" />
    </>,
  ),
  mk(
    "ladybug",
    "Ladybug",
    "animals",
    ["ladybug", "ladybird", "insect", "bug", "l"],
    V,
    <>
      <path d="M32 26 C34 16 66 16 68 26" />
      <path d="M50 26 C20 26 14 52 22 70 C30 88 70 88 78 70 C86 52 80 26 50 26 Z" />
      <path d="M50 26 L50 86" />
      <circle cx="36" cy="48" r="4" fill="currentColor" />
      <circle cx="64" cy="48" r="4" fill="currentColor" />
      <circle cx="36" cy="68" r="3.5" fill="currentColor" />
      <circle cx="64" cy="68" r="3.5" fill="currentColor" />
      <path d="M42 18 L38 8 M58 18 L62 8" />
    </>,
  ),
  mk(
    "snail",
    "Snail",
    "animals",
    ["snail", "shell", "slow", "garden", "s"],
    "0 0 110 90",
    <>
      <path d="M10 74 L82 74 C96 74 98 60 92 52 C90 40 84 30 82 24" />
      <path d="M10 74 C4 74 4 62 12 60 C22 58 24 62 24 62" />
      <circle cx="54" cy="46" r="26" />
      <path d="M54 46 C54 40 60 38 62 44 C64 52 52 56 46 50 C40 42 48 34 58 34" strokeWidth="2.5" />
      <path d="M82 24 L78 12 M90 28 L98 18" />
    </>,
  ),
  mk(
    "spider",
    "Spider",
    "animals",
    ["spider", "insect", "web", "eight legs", "s"],
    V,
    <>
      <circle cx="50" cy="40" r="10" />
      <ellipse cx="50" cy="66" rx="16" ry="18" />
      <path d="M40 38 C26 28 16 34 12 44 M40 44 C24 44 14 54 14 66 M42 52 C32 58 26 72 28 88" />
      <path d="M60 38 C74 28 84 34 88 44 M60 44 C76 44 86 54 86 66 M58 52 C68 58 74 72 72 88" />
      <path d="M50 8 L50 30" strokeWidth="2" />
    </>,
  ),
  mk(
    "rabbit",
    "Rabbit",
    "animals",
    ["rabbit", "bunny", "hare", "pet", "r"],
    V,
    <>
      <path d="M36 40 C26 26 26 6 36 6 C46 6 46 28 44 38" />
      <path d="M64 40 C74 26 74 6 64 6 C54 6 54 28 56 38" />
      <ellipse cx="50" cy="60" rx="26" ry="26" />
      <circle cx="40" cy="54" r="3" fill="currentColor" />
      <circle cx="60" cy="54" r="3" fill="currentColor" />
      <polygon points="46,64 54,64 50,69" fill="currentColor" />
      <path d="M50 69 L50 74 M44 76 Q50 80 56 76" strokeWidth="2.5" />
      <path d="M26 64 L12 62 M26 70 L12 74 M74 64 L88 62 M74 70 L88 74" strokeWidth="2" />
    </>,
  ),
  mk(
    "frog",
    "Frog",
    "animals",
    ["frog", "pond", "jump", "amphibian", "f"],
    V,
    <>
      <circle cx="30" cy="30" r="12" />
      <circle cx="70" cy="30" r="12" />
      <circle cx="30" cy="30" r="4" fill="currentColor" />
      <circle cx="70" cy="30" r="4" fill="currentColor" />
      <path d="M18 36 C6 52 12 78 34 84 L66 84 C88 78 94 52 82 36 C74 42 26 42 18 36 Z" />
      <path d="M30 62 C42 76 58 76 70 62" />
      <path d="M22 84 C14 86 10 92 14 94 L30 94 M78 84 C86 86 90 92 86 94 L70 94" />
    </>,
  ),
  mk(
    "turtle",
    "Turtle",
    "animals",
    ["turtle", "tortoise", "shell", "slow", "t"],
    "0 0 110 80",
    <>
      <path d="M20 54 C20 20 80 20 80 54 Z" />
      <path d="M50 24 L50 54 M34 30 L38 54 M66 30 L62 54" strokeWidth="2" />
      <path d="M80 44 C92 38 100 40 100 48 C98 54 88 54 82 52" />
      <circle cx="94" cy="44" r="1.8" fill="currentColor" />
      <path d="M30 54 L28 68 L42 68 L42 54 M58 54 L58 68 L72 68 L70 54" />
      <path d="M20 54 L10 60" />
    </>,
  ),
  mk(
    "pig",
    "Pig",
    "animals",
    ["pig", "piggy", "farm", "oink", "p"],
    V,
    <>
      <path d="M24 34 L18 14 L40 26 M76 34 L82 14 L60 26" />
      <circle cx="50" cy="52" r="34" />
      <ellipse cx="50" cy="60" rx="14" ry="10" />
      <circle cx="45" cy="60" r="2" fill="currentColor" />
      <circle cx="55" cy="60" r="2" fill="currentColor" />
      <circle cx="36" cy="44" r="3" fill="currentColor" />
      <circle cx="64" cy="44" r="3" fill="currentColor" />
    </>,
  ),
  mk(
    "lion",
    "Lion",
    "animals",
    ["lion", "king", "jungle", "roar", "mane", "l"],
    V,
    <>
      <path d="M50 6 L58 14 L70 10 L72 22 L84 26 L80 38 L90 48 L80 58 L84 70 L72 74 L68 86 L56 84 L50 94 L44 84 L32 86 L28 74 L16 70 L20 58 L10 48 L20 38 L16 26 L28 22 L30 10 L42 14 Z" />
      <circle cx="50" cy="50" r="24" />
      <circle cx="41" cy="44" r="3" fill="currentColor" />
      <circle cx="59" cy="44" r="3" fill="currentColor" />
      <polygon points="46,54 54,54 50,60" fill="currentColor" />
      <path d="M50 60 L50 64 M42 66 Q50 70 58 66" strokeWidth="2.5" />
    </>,
  ),

  // ================= VEHICLES =================
  mk(
    "bus",
    "Bus",
    "vehicles",
    ["bus", "vehicle", "school bus", "road", "transport", "b"],
    "0 0 110 80",
    <>
      <rect x="6" y="10" width="98" height="50" rx="8" />
      <path d="M6 38 L104 38" />
      <rect x="14" y="18" width="18" height="14" />
      <rect x="40" y="18" width="18" height="14" />
      <rect x="66" y="18" width="18" height="14" />
      <path d="M92 18 L98 18 L98 32 L92 32 Z" />
      <circle cx="28" cy="62" r="9" fill="none" />
      <circle cx="82" cy="62" r="9" fill="none" />
    </>,
  ),
  mk(
    "aeroplane",
    "Aeroplane",
    "vehicles",
    ["aeroplane", "airplane", "plane", "jet", "fly", "sky", "vehicle", "a"],
    V,
    <path d="M10 56 L30 50 L44 46 L24 16 L36 14 L66 40 L84 36 C94 34 96 44 88 48 L68 56 L56 86 L44 86 L48 58 L30 62 L18 70 L12 66 Z" />,
  ),
  mk(
    "helicopter",
    "Helicopter",
    "vehicles",
    ["helicopter", "fly", "sky", "vehicle", "h"],
    "0 0 110 90",
    <>
      <path d="M14 10 L86 10 M50 10 L50 22" />
      <path d="M26 50 C26 30 42 22 58 22 C74 22 82 36 82 50 C82 56 78 60 72 60 L32 60 C28 60 26 56 26 50 Z" />
      <path d="M82 40 L104 34 M104 24 L104 44" />
      <path d="M34 34 L58 34 L58 50 L30 50 C30 42 32 38 34 34 Z" />
      <path d="M30 74 L76 74 M40 60 L40 74 M64 60 L64 74" />
    </>,
  ),
  mk(
    "boat",
    "Boat",
    "vehicles",
    ["boat", "ship", "sail", "water", "sea", "vehicle", "b"],
    V,
    <>
      <path d="M50 12 L50 66" />
      <path d="M50 14 L82 58 L50 58 Z" />
      <path d="M44 24 L20 58 L44 58" />
      <path d="M12 68 L88 68 C84 80 76 86 66 86 L34 86 C24 86 16 80 12 68 Z" />
    </>,
  ),
  mk(
    "bicycle",
    "Bicycle",
    "vehicles",
    ["bicycle", "cycle", "bike", "ride", "wheels", "vehicle", "b"],
    "0 0 110 80",
    <>
      <circle cx="26" cy="54" r="18" />
      <circle cx="84" cy="54" r="18" />
      <path d="M26 54 L44 28 L70 28 L84 54 M44 28 L56 54 L26 54 M56 54 L70 28" />
      <path d="M38 22 L50 22 M68 28 L72 14 L80 14" />
    </>,
  ),
  mk(
    "train",
    "Train",
    "vehicles",
    ["train", "engine", "railway", "rail", "vehicle", "t"],
    "0 0 110 80",
    <>
      <path d="M12 20 L62 20 L62 56 L12 56 Z" />
      <path d="M62 32 L98 32 L98 56 L62 56" />
      <path d="M18 10 L34 10 L34 20" />
      <rect x="20" y="26" width="14" height="14" />
      <rect x="42" y="26" width="14" height="14" />
      <circle cx="26" cy="62" r="7" />
      <circle cx="48" cy="62" r="7" />
      <circle cx="80" cy="62" r="7" />
      <path d="M10 70 L102 70" strokeWidth="2" />
    </>,
  ),
  mk(
    "truck",
    "Truck",
    "vehicles",
    ["truck", "lorry", "vehicle", "load", "t"],
    "0 0 110 80",
    <>
      <rect x="6" y="14" width="58" height="42" />
      <path d="M64 28 L88 28 L102 42 L102 56 L64 56" />
      <path d="M72 33 L86 33 L94 42 L72 42 Z" />
      <circle cx="26" cy="58" r="9" />
      <circle cx="84" cy="58" r="9" />
    </>,
  ),
  mk(
    "rocket",
    "Rocket",
    "vehicles",
    ["rocket", "space", "launch", "fly", "r"],
    V,
    <>
      <path d="M50 6 C70 20 72 50 66 72 L34 72 C28 50 30 20 50 6 Z" />
      <circle cx="50" cy="38" r="9" />
      <path d="M34 54 L18 74 L18 86 L34 78 M66 54 L82 74 L82 86 L66 78" />
      <path d="M42 80 L50 94 L58 80" />
    </>,
  ),

  // ================= BODY =================
  mk(
    "hand",
    "Hand",
    "body",
    ["hand", "palm", "fingers", "five", "h"],
    V,
    <path d="M30 92 C22 80 18 66 16 52 L16 40 C16 34 26 34 26 40 L28 52 L28 16 C28 10 38 10 38 16 L38 44 L40 8 C40 2 50 2 50 8 L50 44 L54 14 C54 8 64 8 64 14 L62 46 L68 28 C70 22 80 26 78 32 L72 64 C70 76 66 84 62 92 Z" />,
  ),
  mk(
    "eye",
    "Eye",
    "body",
    ["eye", "see", "look", "e"],
    "0 0 100 70",
    <>
      <path d="M6 35 C22 6 78 6 94 35 C78 64 22 64 6 35 Z" />
      <circle cx="50" cy="35" r="15" />
      <circle cx="50" cy="35" r="6" fill="currentColor" />
    </>,
  ),
  mk(
    "ear",
    "Ear",
    "body",
    ["ear", "hear", "listen", "e"],
    V,
    <>
      <path d="M44 10 C20 10 16 36 24 54 C30 68 36 70 38 82 C40 94 62 96 66 80 C68 70 80 66 82 46 C84 24 66 10 44 10 Z" />
      <path d="M44 28 C32 28 32 44 40 50 C46 54 48 60 46 66" strokeWidth="2.5" />
    </>,
  ),
  mk(
    "nose",
    "Nose",
    "body",
    ["nose", "smell", "sniff", "n"],
    V,
    <>
      <path d="M50 8 C48 28 44 50 40 62 C30 64 24 72 30 80 C36 88 46 84 50 82 C54 84 64 88 70 80 C76 72 70 64 60 62 C56 50 52 28 50 8 Z" />
      <circle cx="40" cy="76" r="2" fill="currentColor" />
      <circle cx="60" cy="76" r="2" fill="currentColor" />
    </>,
  ),
  mk(
    "mouth",
    "Mouth",
    "body",
    ["mouth", "lips", "smile", "talk", "eat", "m"],
    "0 0 100 70",
    <>
      <path d="M8 34 C24 18 38 14 50 22 C62 14 76 18 92 34 C76 56 24 56 8 34 Z" />
      <path d="M8 34 C30 40 70 40 92 34" />
    </>,
  ),
  mk(
    "foot",
    "Foot",
    "body",
    ["foot", "feet", "toes", "walk", "f"],
    V,
    <>
      <path d="M42 8 C58 8 62 26 58 44 C56 56 62 66 66 78 C68 88 54 94 42 92 C30 90 28 78 32 66 C36 54 28 40 30 26 C32 14 36 8 42 8 Z" />
      <circle cx="70" cy="30" r="5" />
      <circle cx="78" cy="46" r="4.5" />
      <circle cx="82" cy="60" r="4" />
      <circle cx="82" cy="72" r="3.5" />
    </>,
  ),
  mk(
    "tooth",
    "Tooth",
    "body",
    ["tooth", "teeth", "dentist", "smile", "t"],
    V,
    <path d="M30 14 C40 8 46 18 50 18 C54 18 60 8 70 14 C84 22 82 44 76 58 C72 70 72 90 62 90 C54 90 56 66 50 66 C44 66 46 90 38 90 C28 90 28 70 24 58 C18 44 16 22 30 14 Z" />,
  ),

  // ================= SCHOOL, HOME & OBJECTS =================
  mk(
    "chair",
    "Chair",
    "objects",
    ["chair", "seat", "sit", "furniture", "c"],
    V,
    <>
      <path d="M30 10 L30 52 M70 10 L70 52 M30 14 L70 14 M30 28 L70 28" />
      <path d="M22 52 L78 52 L78 62 L22 62 Z" />
      <path d="M26 62 L26 92 M74 62 L74 92" />
    </>,
  ),
  mk(
    "table",
    "Table",
    "objects",
    ["table", "desk", "furniture", "t"],
    "0 0 100 90",
    <>
      <rect x="8" y="22" width="84" height="12" rx="2" />
      <path d="M18 34 L18 82 M82 34 L82 82" />
    </>,
  ),
  mk(
    "bed",
    "Bed",
    "objects",
    ["bed", "sleep", "night", "furniture", "b"],
    "0 0 110 80",
    <>
      <path d="M8 14 L8 70 M102 40 L102 70 M8 56 L102 56" />
      <path d="M8 40 L102 40 L102 56 L8 56" />
      <rect x="14" y="26" width="26" height="14" rx="6" />
    </>,
  ),
  mk(
    "book",
    "Book",
    "objects",
    ["book", "read", "school", "story", "b"],
    "0 0 110 80",
    <>
      <path d="M55 20 C42 10 22 10 8 14 L8 66 C22 62 42 62 55 72 C68 62 88 62 102 66 L102 14 C88 10 68 10 55 20 Z" />
      <path d="M55 20 L55 72" />
      <path d="M18 26 C26 24 36 24 46 28 M18 38 C26 36 36 36 46 40 M64 28 C74 24 84 24 92 26 M64 40 C74 36 84 36 92 38" strokeWidth="2" />
    </>,
  ),
  mk(
    "schoolbag",
    "School Bag",
    "objects",
    ["bag", "schoolbag", "school", "backpack", "b"],
    V,
    <>
      <path d="M36 22 C36 6 64 6 64 22" />
      <path d="M24 22 L76 22 C82 22 84 28 84 34 L84 84 C84 90 80 92 76 92 L24 92 C18 92 16 90 16 84 L16 34 C16 28 18 22 24 22 Z" />
      <path d="M26 58 L74 58 L74 80 L26 80 Z" />
      <path d="M44 66 L56 66" />
    </>,
  ),
  mk(
    "key",
    "Key",
    "objects",
    ["key", "lock", "open", "k"],
    "0 0 110 60",
    <>
      <circle cx="26" cy="30" r="18" />
      <circle cx="26" cy="30" r="6" />
      <path d="M44 30 L102 30 M86 30 L86 46 M98 30 L98 42" />
    </>,
  ),
  mk(
    "bell",
    "Bell",
    "objects",
    ["bell", "ring", "school", "b"],
    V,
    <>
      <path d="M50 10 L50 18" />
      <path d="M22 76 C28 66 28 50 30 40 C32 26 40 18 50 18 C60 18 68 26 70 40 C72 50 72 66 78 76 Z" />
      <path d="M42 84 C44 92 56 92 58 84" />
    </>,
  ),
  mk(
    "spoon",
    "Spoon",
    "objects",
    ["spoon", "eat", "kitchen", "s"],
    V,
    <>
      <ellipse cx="50" cy="26" rx="16" ry="20" />
      <path d="M46 46 C46 58 44 70 44 92 L56 92 C56 70 54 58 54 46" />
    </>,
  ),
  mk(
    "shoe",
    "Shoe",
    "objects",
    ["shoe", "foot", "wear", "s"],
    "0 0 110 70",
    <>
      <path d="M8 14 L38 14 C40 30 52 36 68 38 C88 40 102 44 102 54 L102 60 L8 60 Z" />
      <path d="M8 50 L102 50" />
      <path d="M44 24 L52 20 M52 32 L60 28" strokeWidth="2.5" />
    </>,
  ),
  mk(
    "hat",
    "Hat",
    "objects",
    ["hat", "cap", "wear", "h"],
    "0 0 110 80",
    <>
      <ellipse cx="55" cy="58" rx="48" ry="12" />
      <path d="M26 56 C26 14 84 14 84 56" />
      <path d="M27 46 C40 52 70 52 83 46" strokeWidth="2.5" />
    </>,
  ),
  mk(
    "glasses",
    "Glasses",
    "objects",
    ["glasses", "spectacles", "see", "eye", "g"],
    "0 0 110 60",
    <>
      <circle cx="30" cy="32" r="20" />
      <circle cx="80" cy="32" r="20" />
      <path d="M50 30 C54 24 56 24 60 30 M10 28 L4 20 M100 28 L106 20" />
    </>,
  ),
  mk(
    "lamp",
    "Lamp",
    "objects",
    ["lamp", "light", "bulb", "l"],
    V,
    <>
      <path d="M38 62 C28 54 26 36 36 26 C46 16 64 20 68 34 C72 46 64 56 62 62 Z" />
      <path d="M38 62 L62 62 M40 72 L60 72 M44 82 L56 82" />
      <path d="M50 8 L50 2 M20 18 L14 12 M80 18 L86 12" strokeWidth="2.5" />
    </>,
  ),
  mk(
    "scissors",
    "Scissors",
    "objects",
    ["scissors", "cut", "school", "craft", "s"],
    V,
    <>
      <circle cx="26" cy="72" r="12" />
      <circle cx="54" cy="80" r="12" />
      <path d="M34 62 L84 12 M52 68 L38 14 L44 8" />
    </>,
  ),

  // ================= WEATHER =================
  mk(
    "cloud",
    "Cloud",
    "weather",
    ["cloud", "sky", "weather", "c"],
    "0 0 110 80",
    <path d="M28 62 C10 62 6 40 24 36 C22 16 48 8 60 24 C76 14 98 24 94 44 C106 48 100 62 88 62 Z" />,
  ),
  mk(
    "rain",
    "Rain",
    "weather",
    ["rain", "rainy", "monsoon", "weather", "water", "r"],
    V,
    <>
      <path d="M26 52 C10 52 8 32 24 28 C22 10 46 4 56 18 C70 10 90 20 86 38 C98 42 94 52 82 52 Z" />
      <path d="M30 64 L24 80 M50 64 L44 80 M70 64 L64 80" />
    </>,
  ),
  mk(
    "raindrop",
    "Raindrop",
    "weather",
    ["raindrop", "drop", "water", "rain", "d"],
    V,
    <path d="M50 8 C38 30 20 46 20 64 C20 82 34 92 50 92 C66 92 80 82 80 64 C80 46 62 30 50 8 Z" />,
  ),
  mk(
    "moon",
    "Moon",
    "weather",
    ["moon", "night", "sky", "crescent", "m"],
    V,
    <>
      <path d="M62 12 C30 14 14 40 20 62 C28 88 62 94 84 74 C56 78 38 56 46 32 C50 22 56 16 62 12 Z" />
      <circle cx="74" cy="30" r="2" fill="currentColor" />
      <circle cx="84" cy="48" r="2" fill="currentColor" />
    </>,
  ),
  mk(
    "rainbow",
    "Rainbow",
    "weather",
    ["rainbow", "colours", "colors", "sky", "rain", "r"],
    "0 0 100 70",
    <>
      <path d="M8 64 C8 14 92 14 92 64" />
      <path d="M20 64 C20 26 80 26 80 64" />
      <path d="M32 64 C32 38 68 38 68 64" />
    </>,
  ),
  mk(
    "snowflake",
    "Snowflake",
    "weather",
    ["snowflake", "snow", "winter", "cold", "s"],
    V,
    <>
      <path d="M50 8 L50 92 M14 29 L86 71 M14 71 L86 29" />
      <path d="M42 14 L50 22 L58 14 M42 86 L50 78 L58 86" strokeWidth="2.5" />
      <path d="M16 44 L26 42 L28 52 M84 56 L74 58 L72 48" strokeWidth="2.5" />
    </>,
  ),
];
