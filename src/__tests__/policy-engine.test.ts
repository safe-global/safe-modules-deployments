import fs from 'fs';
import path from 'path';
import { getAddress } from 'viem';
import {
  getAllowPolicyDeployment,
  getDenyPolicyDeployment,
  getAllowedModulePolicyDeployment,
  getCoSignerPolicyDeployment,
  getERC20ApprovePolicyDeployment,
  getERC20TransferPolicyDeployment,
  getMultiSendPolicyDeployment,
  getNativeTransferPolicyDeployment,
  getSafePolicyGuardDeployment,
  getSafePolicyGuardDeployments,
  SafePolicyGuardConfig,
} from '../policy-engine';
import { Deployment, DeploymentFilter } from '../types';

const CHAIN_SEPOLIA = '11155111';
const CHAIN_UNKNOWN = '999999';
const UINT256_MAX = 2n ** 256n - 1n;

// Expected values are hard-coded on purpose: they must not be derived from the asset files.
const POLICIES: [string, (filter?: DeploymentFilter) => Deployment | undefined, string][] = [
  ['AllowPolicy', getAllowPolicyDeployment, '0xcDa5e8740EaBe7E3717E80dff69c96B4fFA2E2b4'],
  ['DenyPolicy', getDenyPolicyDeployment, '0x40471856aF08eAa7f63d01897F2E104091D57ea0'],
  ['AllowedModulePolicy', getAllowedModulePolicyDeployment, '0x3D54991aeb1d8e55E0DB390233B3CCFBa7A64C87'],
  ['CoSignerPolicy', getCoSignerPolicyDeployment, '0xA67a83EE20cf4556c8BCe5f5B7c5C404E8DF424F'],
  ['ERC20ApprovePolicy', getERC20ApprovePolicyDeployment, '0x20d33a6d0Ce3b95Bd857e47646c0e09bC817D1dE'],
  ['ERC20TransferPolicy', getERC20TransferPolicyDeployment, '0x53B8Cf91c70dCE1C0F3D60d579440f4d60C62587'],
  ['MultiSendPolicy', getMultiSendPolicyDeployment, '0x5A310123A9A387e82068E76A0d81A231Ee17Be98'],
  ['NativeTransferPolicy', getNativeTransferPolicyDeployment, '0x55aAC129395C283a30e8C93Dcd223141205cABdC'],
];

const GUARDS: [bigint, bigint, string][] = [
  [0n, 604800n, '0x35dbd75dA862777224Ce2F56403377889fc848ce'],
  [300n, 604800n, '0x670AD3afc0D4349070C5047B1Ac127BFa1Ee961B'],
  [600n, 604800n, '0x7768b510C8550E35DB85410842F9C85A8C88d97c'],
  [3600n, 604800n, '0x4A3f6c8DFe0991aC0defE24c24047f116ab354F4'],
  [86400n, 604800n, '0x6A268B120F2A59aD8FbBcB640BA400Fc6b586C36'],
  [60n, 300n, '0xf72B9e66c1d76B30D1bAc9d06254125467DAD488'],
];

describe.each(POLICIES)('get%sDeployment', (contractName, getter, address) => {
  it('returns undefined by default because the deployment is not released', () => {
    expect(getter()).toBeUndefined();
  });

  it('returns the deployment for Sepolia', () => {
    const deployment = getter({ network: CHAIN_SEPOLIA });
    expect(deployment).toBeDefined();
    expect(deployment?.contractName).toBe(contractName);
    expect(deployment?.version).toBe('1.0.0');
    expect(deployment?.released).toBe(false);
    expect(deployment?.constructorArgs).toBeUndefined();
    expect(deployment?.networkAddresses).toEqual({ [CHAIN_SEPOLIA]: address });
  });

  it('returns undefined for an unknown network', () => {
    expect(getter({ network: CHAIN_UNKNOWN })).toBeUndefined();
  });
});

describe('getSafePolicyGuardDeployment', () => {
  describe.each(GUARDS)('delay %s, expiry %s', (delay, expiry, address) => {
    it('returns undefined by default because the deployment is not released', () => {
      expect(getSafePolicyGuardDeployment({ delay, expiry })).toBeUndefined();
    });

    it('returns its own deployment for Sepolia', () => {
      const deployment = getSafePolicyGuardDeployment({ delay, expiry }, { network: CHAIN_SEPOLIA });
      expect(deployment).toBeDefined();
      expect(deployment?.contractName).toBe('SafePolicyGuard');
      expect(deployment?.version).toBe('1.0.0');
      expect(deployment?.released).toBe(false);
      expect(deployment?.constructorArgs).toEqual({ delay: delay.toString(), expiry: expiry.toString() });
      expect(deployment?.networkAddresses).toEqual({ [CHAIN_SEPOLIA]: address });
    });

    it('returns undefined for an unknown network', () => {
      expect(getSafePolicyGuardDeployment({ delay, expiry }, { network: CHAIN_UNKNOWN })).toBeUndefined();
    });
  });

  it.each<[bigint, bigint]>([
    [180n, 604800n],
    [300n, 300n],
    [60n, 604800n],
    [604800n, 300n],
    [0n, 1n],
    [UINT256_MAX, UINT256_MAX],
  ])('returns undefined for the unregistered pair delay %s, expiry %s', (delay, expiry) => {
    expect(getSafePolicyGuardDeployment({ delay, expiry }, { network: CHAIN_SEPOLIA })).toBeUndefined();
    expect(getSafePolicyGuardDeployment({ delay, expiry }, { released: false })).toBeUndefined();
  });

  it.each<[string, bigint, bigint]>([
    ['negative delay', -1n, 604800n],
    ['delay above uint256', UINT256_MAX + 1n, 604800n],
    ['zero expiry, which the constructor rejects', 0n, 0n],
    ['negative expiry', 0n, -1n],
    ['expiry above uint256', 0n, UINT256_MAX + 1n],
  ])('throws a RangeError for %s', (_, delay, expiry) => {
    expect(() => getSafePolicyGuardDeployment({ delay, expiry }, { network: CHAIN_SEPOLIA })).toThrow(RangeError);
  });

  it.each<[string, unknown]>([
    ['a number delay', { delay: 300, expiry: 604800n }],
    ['a number expiry', { delay: 300n, expiry: 604800 }],
    ['a string delay', { delay: '300', expiry: 604800n }],
    ['a string expiry', { delay: 300n, expiry: '604800' }],
    ['a missing delay', { expiry: 604800n }],
    ['a missing expiry', { delay: 300n }],
    ['a null value', { delay: null, expiry: 604800n }],
    ['a missing config', undefined],
  ])('throws a TypeError for %s', (_, config) => {
    expect(() => getSafePolicyGuardDeployment(config as SafePolicyGuardConfig, { network: CHAIN_SEPOLIA })).toThrow(
      TypeError,
    );
  });

  it('validates the config even when the default filter would return undefined', () => {
    expect(() => getSafePolicyGuardDeployment({ delay: 0n, expiry: 0n })).toThrow(RangeError);
  });
});

describe('getSafePolicyGuardDeployments', () => {
  const expected = GUARDS.map(([, , address]) => address).sort();
  const addresses = (deployments: Deployment[]) => deployments.map((d) => d.networkAddresses[CHAIN_SEPOLIA]).sort();

  it('returns an empty list by default because no configuration is released', () => {
    expect(getSafePolicyGuardDeployments()).toEqual([]);
  });

  it('returns every configuration for Sepolia', () => {
    expect(addresses(getSafePolicyGuardDeployments({ network: CHAIN_SEPOLIA }))).toEqual(expected);
  });

  it('returns every configuration for version 1.0.0', () => {
    expect(addresses(getSafePolicyGuardDeployments({ version: '1.0.0' }))).toEqual(expected);
  });

  it('returns an empty list for an unknown network or version', () => {
    expect(getSafePolicyGuardDeployments({ network: CHAIN_UNKNOWN })).toEqual([]);
    expect(getSafePolicyGuardDeployments({ version: '9.9.9' })).toEqual([]);
  });
});

describe('policy-engine asset integrity', () => {
  const root = path.join(__dirname, '..', 'assets', 'policy-engine');
  const files = fs.readdirSync(root).flatMap((versionDir) =>
    fs.readdirSync(path.join(root, versionDir)).map((file) => ({
      versionDir,
      file,
      name: `${versionDir}/${file}`,
      json: JSON.parse(fs.readFileSync(path.join(root, versionDir, file), 'utf8')) as Deployment,
    })),
  );
  const guards = files.filter(({ json }) => json.contractName === 'SafePolicyGuard');
  const policies = files.filter(({ json }) => json.contractName !== 'SafePolicyGuard');
  const DECIMAL = /^(0|[1-9][0-9]*)$/;

  it('contains exactly the expected files', () => {
    expect(files.map(({ name }) => name).sort()).toEqual(
      [
        'allow-policy.json',
        'allowed-module-policy.json',
        'co-signer-policy.json',
        'deny-policy.json',
        'erc20-approve-policy.json',
        'erc20-transfer-policy.json',
        'multi-send-policy.json',
        'native-transfer-policy.json',
        ...GUARDS.map(([delay, expiry]) => `safe-policy-guard-delay-${delay}-expiry-${expiry}.json`),
      ]
        .map((file) => `v1.0.0/${file}`)
        .sort(),
    );
  });

  it.each(files)('$name has the expected shape, version and release flag', ({ versionDir, json }) => {
    expect(Object.keys(json).filter((key) => key !== 'constructorArgs')).toEqual([
      'released',
      'contractName',
      'version',
      'networkAddresses',
      'abi',
    ]);
    expect(json.version).toBe('1.0.0');
    expect(versionDir).toBe(`v${json.version}`);
    expect(json.released).toBe(false);
    expect(Array.isArray(json.abi)).toBe(true);
    expect(json.abi.length).toBeGreaterThan(0);
  });

  it.each(files)('$name has checksummed addresses on Sepolia only', ({ json }) => {
    expect(Object.keys(json.networkAddresses)).toEqual([CHAIN_SEPOLIA]);
    for (const address of Object.values(json.networkAddresses)) {
      expect(getAddress(address)).toBe(address);
    }
  });

  it.each(guards)('$name is named after its constructorArgs', ({ file, json }) => {
    expect(Object.keys(json.constructorArgs ?? {})).toEqual(['delay', 'expiry']);
    const { delay, expiry } = json.constructorArgs as Record<string, string>;
    expect(delay).toMatch(DECIMAL);
    expect(expiry).toMatch(DECIMAL);
    expect(BigInt(expiry)).toBeGreaterThan(0n);
    expect(file).toBe(`safe-policy-guard-delay-${delay}-expiry-${expiry}.json`);
  });

  it.each(policies)('$name is not a guard and has no constructorArgs', ({ file, json }) => {
    expect(json.constructorArgs).toBeUndefined();
    expect(file.startsWith('safe-policy-guard')).toBe(false);
  });

  it('has no two guard files with the same (version, delay, expiry)', () => {
    const keys = guards.map(
      ({ json }) => `${json.version}:${json.constructorArgs?.delay}:${json.constructorArgs?.expiry}`,
    );
    expect(guards).toHaveLength(GUARDS.length);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('has no address that appears twice on a chain', () => {
    const seen = files.flatMap(({ json }) =>
      Object.entries(json.networkAddresses).map(([chain, address]) => `${chain}:${address.toLowerCase()}`),
    );
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('has deeply equal ABIs across all guard files', () => {
    for (const { json } of guards) {
      expect(json.abi).toEqual(guards[0].json.abi);
    }
  });

  it('registers every guard file in the getters', () => {
    expect(getSafePolicyGuardDeployments({ released: false })).toHaveLength(guards.length);
    for (const { json } of guards) {
      const { delay, expiry } = json.constructorArgs as Record<string, string>;
      expect(
        getSafePolicyGuardDeployment({ delay: BigInt(delay), expiry: BigInt(expiry) }, { released: false }),
      ).toEqual(json);
    }
  });
});
