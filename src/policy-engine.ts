import AllowPolicy100 from './assets/policy-engine/v1.0.0/allow-policy.json';
import DenyPolicy100 from './assets/policy-engine/v1.0.0/deny-policy.json';
import AllowedModulePolicy100 from './assets/policy-engine/v1.0.0/allowed-module-policy.json';
import CoSignerPolicy100 from './assets/policy-engine/v1.0.0/co-signer-policy.json';
import ERC20ApprovePolicy100 from './assets/policy-engine/v1.0.0/erc20-approve-policy.json';
import ERC20TransferPolicy100 from './assets/policy-engine/v1.0.0/erc20-transfer-policy.json';
import MultiSendPolicy100 from './assets/policy-engine/v1.0.0/multi-send-policy.json';
import NativeTransferPolicy100 from './assets/policy-engine/v1.0.0/native-transfer-policy.json';
import SafePolicyGuard100Delay0Expiry604800 from './assets/policy-engine/v1.0.0/safe-policy-guard-delay-0-expiry-604800.json';
import SafePolicyGuard100Delay300Expiry604800 from './assets/policy-engine/v1.0.0/safe-policy-guard-delay-300-expiry-604800.json';
import SafePolicyGuard100Delay600Expiry604800 from './assets/policy-engine/v1.0.0/safe-policy-guard-delay-600-expiry-604800.json';
import SafePolicyGuard100Delay3600Expiry604800 from './assets/policy-engine/v1.0.0/safe-policy-guard-delay-3600-expiry-604800.json';
import SafePolicyGuard100Delay86400Expiry604800 from './assets/policy-engine/v1.0.0/safe-policy-guard-delay-86400-expiry-604800.json';
import SafePolicyGuard100Delay60Expiry300 from './assets/policy-engine/v1.0.0/safe-policy-guard-delay-60-expiry-300.json';
import { DeploymentFilter, Deployment } from './types';
import { applyFilterDefaults, findDeployment } from './utils';

// The arrays should be sorted from the latest version to the oldest.
const ALLOW_POLICY_DEPLOYMENTS: Deployment[] = [AllowPolicy100];
const DENY_POLICY_DEPLOYMENTS: Deployment[] = [DenyPolicy100];
const ALLOWED_MODULE_POLICY_DEPLOYMENTS: Deployment[] = [AllowedModulePolicy100];
const CO_SIGNER_POLICY_DEPLOYMENTS: Deployment[] = [CoSignerPolicy100];
const ERC20_APPROVE_POLICY_DEPLOYMENTS: Deployment[] = [ERC20ApprovePolicy100];
const ERC20_TRANSFER_POLICY_DEPLOYMENTS: Deployment[] = [ERC20TransferPolicy100];
const MULTI_SEND_POLICY_DEPLOYMENTS: Deployment[] = [MultiSendPolicy100];
const NATIVE_TRANSFER_POLICY_DEPLOYMENTS: Deployment[] = [NativeTransferPolicy100];

// One entry per `SafePolicyGuard` configuration (a delay and expiry pair) and version.
// Entries that share a configuration should be sorted from the latest version to the oldest.
const SAFE_POLICY_GUARD_DEPLOYMENTS: Deployment[] = [
  SafePolicyGuard100Delay0Expiry604800,
  SafePolicyGuard100Delay300Expiry604800,
  SafePolicyGuard100Delay600Expiry604800,
  SafePolicyGuard100Delay3600Expiry604800,
  SafePolicyGuard100Delay86400Expiry604800,
  SafePolicyGuard100Delay60Expiry300,
];

/**
 * Constructor arguments of `SafePolicyGuard(uint256 delay, uint256 expiry)`, in seconds.
 */
export interface SafePolicyGuardConfig {
  delay: bigint;
  expiry: bigint;
}

const UINT256_MAX = 2n ** 256n - 1n;

// Rejects anything the `SafePolicyGuard` constructor could not have been deployed with.
const assertUint256 = (name: string, value: unknown, min: bigint): bigint => {
  if (typeof value !== 'bigint') {
    throw new TypeError(`SafePolicyGuard ${name} must be a bigint, got ${typeof value}`);
  }
  if (value < min || value > UINT256_MAX) {
    throw new RangeError(`SafePolicyGuard ${name} must be between ${min} and 2^256 - 1, got ${value}`);
  }
  return value;
};

const guardConfigKey = (deployment: Deployment): string =>
  `${deployment.constructorArgs?.delay}:${deployment.constructorArgs?.expiry}`;

export const getAllowPolicyDeployment = (filter?: DeploymentFilter): Deployment | undefined => {
  return findDeployment(applyFilterDefaults(filter), ALLOW_POLICY_DEPLOYMENTS);
};

export const getDenyPolicyDeployment = (filter?: DeploymentFilter): Deployment | undefined => {
  return findDeployment(applyFilterDefaults(filter), DENY_POLICY_DEPLOYMENTS);
};

export const getAllowedModulePolicyDeployment = (filter?: DeploymentFilter): Deployment | undefined => {
  return findDeployment(applyFilterDefaults(filter), ALLOWED_MODULE_POLICY_DEPLOYMENTS);
};

export const getCoSignerPolicyDeployment = (filter?: DeploymentFilter): Deployment | undefined => {
  return findDeployment(applyFilterDefaults(filter), CO_SIGNER_POLICY_DEPLOYMENTS);
};

export const getERC20ApprovePolicyDeployment = (filter?: DeploymentFilter): Deployment | undefined => {
  return findDeployment(applyFilterDefaults(filter), ERC20_APPROVE_POLICY_DEPLOYMENTS);
};

export const getERC20TransferPolicyDeployment = (filter?: DeploymentFilter): Deployment | undefined => {
  return findDeployment(applyFilterDefaults(filter), ERC20_TRANSFER_POLICY_DEPLOYMENTS);
};

export const getMultiSendPolicyDeployment = (filter?: DeploymentFilter): Deployment | undefined => {
  return findDeployment(applyFilterDefaults(filter), MULTI_SEND_POLICY_DEPLOYMENTS);
};

export const getNativeTransferPolicyDeployment = (filter?: DeploymentFilter): Deployment | undefined => {
  return findDeployment(applyFilterDefaults(filter), NATIVE_TRANSFER_POLICY_DEPLOYMENTS);
};

/**
 * Returns the `SafePolicyGuard` deployment whose constructor arguments equal `config` exactly, or
 * `undefined` if that configuration is not registered for the filter. It never falls back to
 * another configuration.
 *
 * `delay` must be a bigint in [0, 2^256 - 1] and `expiry` a bigint in [1, 2^256 - 1], the values
 * the constructor accepts. Anything else throws a `TypeError` or `RangeError`.
 */
export const getSafePolicyGuardDeployment = (
  config: SafePolicyGuardConfig,
  filter?: DeploymentFilter,
): Deployment | undefined => {
  const delay = assertUint256('delay', config?.delay, 0n).toString();
  const expiry = assertUint256('expiry', config?.expiry, 1n).toString();
  return findDeployment(
    applyFilterDefaults(filter),
    SAFE_POLICY_GUARD_DEPLOYMENTS.filter(
      (deployment) => deployment.constructorArgs?.delay === delay && deployment.constructorArgs?.expiry === expiry,
    ),
  );
};

/**
 * Returns one `SafePolicyGuard` deployment for every configuration that passes the filter.
 */
export const getSafePolicyGuardDeployments = (filter?: DeploymentFilter): Deployment[] => {
  const criteria = applyFilterDefaults(filter);
  const configs = [...new Set(SAFE_POLICY_GUARD_DEPLOYMENTS.map(guardConfigKey))];
  return configs
    .map((config) =>
      findDeployment(
        criteria,
        SAFE_POLICY_GUARD_DEPLOYMENTS.filter((deployment) => guardConfigKey(deployment) === config),
      ),
    )
    .filter((deployment): deployment is Deployment => deployment !== undefined);
};
