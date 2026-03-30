import type { Input } from "../type";

type PlayerLike = {
  input: (input: Input) => void;
};

type InputProfile = [keyof Input, string][];

const DEFAULT_INPUT: Input = {
  left: false,
  right: false,
};

// TODO: multiple players
const PLAYER_INPUT_PROFILES: InputProfile[] = [
  [
    ["left", "ArrowLeft"],
    ["right", "ArrowRight"],
  ],
];

export class InputSystem {
  private inputs: [Input] = [{ ...DEFAULT_INPUT }];

  private handleKeydown = (e: KeyboardEvent) => {
    for (const [index, profile] of PLAYER_INPUT_PROFILES.entries()) {
      for (const [inputKey, code] of profile) {
        if (e.code === code) this.inputs[index][inputKey] = true;
      }
    }
  };

  private handleKeyup = (e: KeyboardEvent) => {
    for (const [index, profile] of PLAYER_INPUT_PROFILES.entries()) {
      for (const [inputKey, code] of profile) {
        if (e.code === code) this.inputs[index][inputKey] = false;
      }
    }
  };

  constructor() {
    window.addEventListener("keydown", this.handleKeydown);
    window.addEventListener("keyup", this.handleKeyup);
  }

  destroy() {
    window.removeEventListener("keydown", this.handleKeydown);
    window.removeEventListener("keyup", this.handleKeyup);
  }

  update(players: [PlayerLike]) {
    for (const [index, player] of players.entries()) {
      player.input(this.inputs[index]);
    }
  }
}
