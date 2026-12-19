// \0rolldown/runtime.js
var __commonJSMin = (cb, mod) => () => (mod || (cb((mod = { exports: {} }).exports, mod, mod.exports), cb = null), mod.exports);
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// node_modules/scheduler/cjs/scheduler.production.js
/**
* @license React
* scheduler.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_scheduler_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	function push(heap, node) {
		var index = heap.length;
		heap.push(node);
		a: for (; 0 < index;) {
			var parentIndex = index - 1 >>> 1, parent = heap[parentIndex];
			if (0 < compare(parent, node)) heap[parentIndex] = node, heap[index] = parent, index = parentIndex;
			else break a;
		}
	}
	function peek(heap) {
		return 0 === heap.length ? null : heap[0];
	}
	function pop(heap) {
		if (0 === heap.length) return null;
		var first = heap[0], last = heap.pop();
		if (last !== first) {
			heap[0] = last;
			a: for (var index = 0, length = heap.length, halfLength = length >>> 1; index < halfLength;) {
				var leftIndex = 2 * (index + 1) - 1, left = heap[leftIndex], rightIndex = leftIndex + 1, right = heap[rightIndex];
				if (0 > compare(left, last)) rightIndex < length && 0 > compare(right, left) ? (heap[index] = right, heap[rightIndex] = last, index = rightIndex) : (heap[index] = left, heap[leftIndex] = last, index = leftIndex);
				else if (rightIndex < length && 0 > compare(right, last)) heap[index] = right, heap[rightIndex] = last, index = rightIndex;
				else break a;
			}
		}
		return first;
	}
	function compare(a, b) {
		var diff = a.sortIndex - b.sortIndex;
		return 0 !== diff ? diff : a.id - b.id;
	}
	exports.unstable_now = void 0;
	if ("object" === typeof performance && "function" === typeof performance.now) {
		var localPerformance = performance;
		exports.unstable_now = function() {
			return localPerformance.now();
		};
	} else {
		var localDate = Date, initialTime = localDate.now();
		exports.unstable_now = function() {
			return localDate.now() - initialTime;
		};
	}
	var taskQueue = [];
	var timerQueue = [];
	var taskIdCounter = 1;
	var currentTask = null;
	var currentPriorityLevel = 3;
	var isPerformingWork = !1;
	var isHostCallbackScheduled = !1;
	var isHostTimeoutScheduled = !1;
	var needsPaint = !1;
	var localSetTimeout = "function" === typeof setTimeout ? setTimeout : null;
	var localClearTimeout = "function" === typeof clearTimeout ? clearTimeout : null;
	var localSetImmediate = "undefined" !== typeof setImmediate ? setImmediate : null;
	function advanceTimers(currentTime) {
		for (var timer = peek(timerQueue); null !== timer;) {
			if (null === timer.callback) pop(timerQueue);
			else if (timer.startTime <= currentTime) pop(timerQueue), timer.sortIndex = timer.expirationTime, push(taskQueue, timer);
			else break;
			timer = peek(timerQueue);
		}
	}
	function handleTimeout(currentTime) {
		isHostTimeoutScheduled = !1;
		advanceTimers(currentTime);
		if (!isHostCallbackScheduled) if (null !== peek(taskQueue)) isHostCallbackScheduled = !0, isMessageLoopRunning || (isMessageLoopRunning = !0, schedulePerformWorkUntilDeadline());
		else {
			var firstTimer = peek(timerQueue);
			null !== firstTimer && requestHostTimeout(handleTimeout, firstTimer.startTime - currentTime);
		}
	}
	var isMessageLoopRunning = !1;
	var taskTimeoutID = -1;
	var frameInterval = 5;
	var startTime = -1;
	function shouldYieldToHost() {
		return needsPaint ? !0 : exports.unstable_now() - startTime < frameInterval ? !1 : !0;
	}
	function performWorkUntilDeadline() {
		needsPaint = !1;
		if (isMessageLoopRunning) {
			var currentTime = exports.unstable_now();
			startTime = currentTime;
			var hasMoreWork = !0;
			try {
				a: {
					isHostCallbackScheduled = !1;
					isHostTimeoutScheduled && (isHostTimeoutScheduled = !1, localClearTimeout(taskTimeoutID), taskTimeoutID = -1);
					isPerformingWork = !0;
					var previousPriorityLevel = currentPriorityLevel;
					try {
						b: {
							advanceTimers(currentTime);
							for (currentTask = peek(taskQueue); null !== currentTask && !(currentTask.expirationTime > currentTime && shouldYieldToHost());) {
								var callback = currentTask.callback;
								if ("function" === typeof callback) {
									currentTask.callback = null;
									currentPriorityLevel = currentTask.priorityLevel;
									var continuationCallback = callback(currentTask.expirationTime <= currentTime);
									currentTime = exports.unstable_now();
									if ("function" === typeof continuationCallback) {
										currentTask.callback = continuationCallback;
										advanceTimers(currentTime);
										hasMoreWork = !0;
										break b;
									}
									currentTask === peek(taskQueue) && pop(taskQueue);
									advanceTimers(currentTime);
								} else pop(taskQueue);
								currentTask = peek(taskQueue);
							}
							if (null !== currentTask) hasMoreWork = !0;
							else {
								var firstTimer = peek(timerQueue);
								null !== firstTimer && requestHostTimeout(handleTimeout, firstTimer.startTime - currentTime);
								hasMoreWork = !1;
							}
						}
						break a;
					} finally {
						currentTask = null, currentPriorityLevel = previousPriorityLevel, isPerformingWork = !1;
					}
					hasMoreWork = void 0;
				}
			} finally {
				hasMoreWork ? schedulePerformWorkUntilDeadline() : isMessageLoopRunning = !1;
			}
		}
	}
	var schedulePerformWorkUntilDeadline;
	if ("function" === typeof localSetImmediate) schedulePerformWorkUntilDeadline = function() {
		localSetImmediate(performWorkUntilDeadline);
	};
	else if ("undefined" !== typeof MessageChannel) {
		var channel = new MessageChannel(), port = channel.port2;
		channel.port1.onmessage = performWorkUntilDeadline;
		schedulePerformWorkUntilDeadline = function() {
			port.postMessage(null);
		};
	} else schedulePerformWorkUntilDeadline = function() {
		localSetTimeout(performWorkUntilDeadline, 0);
	};
	function requestHostTimeout(callback, ms) {
		taskTimeoutID = localSetTimeout(function() {
			callback(exports.unstable_now());
		}, ms);
	}
	exports.unstable_IdlePriority = 5;
	exports.unstable_ImmediatePriority = 1;
	exports.unstable_LowPriority = 4;
	exports.unstable_NormalPriority = 3;
	exports.unstable_Profiling = null;
	exports.unstable_UserBlockingPriority = 2;
	exports.unstable_cancelCallback = function(task) {
		task.callback = null;
	};
	exports.unstable_forceFrameRate = function(fps) {
		0 > fps || 125 < fps ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : frameInterval = 0 < fps ? Math.floor(1e3 / fps) : 5;
	};
	exports.unstable_getCurrentPriorityLevel = function() {
		return currentPriorityLevel;
	};
	exports.unstable_next = function(eventHandler) {
		switch (currentPriorityLevel) {
			case 1:
			case 2:
			case 3:
				var priorityLevel = 3;
				break;
			default: priorityLevel = currentPriorityLevel;
		}
		var previousPriorityLevel = currentPriorityLevel;
		currentPriorityLevel = priorityLevel;
		try {
			return eventHandler();
		} finally {
			currentPriorityLevel = previousPriorityLevel;
		}
	};
	exports.unstable_requestPaint = function() {
		needsPaint = !0;
	};
	exports.unstable_runWithPriority = function(priorityLevel, eventHandler) {
		switch (priorityLevel) {
			case 1:
			case 2:
			case 3:
			case 4:
			case 5: break;
			default: priorityLevel = 3;
		}
		var previousPriorityLevel = currentPriorityLevel;
		currentPriorityLevel = priorityLevel;
		try {
			return eventHandler();
		} finally {
			currentPriorityLevel = previousPriorityLevel;
		}
	};
	exports.unstable_scheduleCallback = function(priorityLevel, callback, options) {
		var currentTime = exports.unstable_now();
		"object" === typeof options && null !== options ? (options = options.delay, options = "number" === typeof options && 0 < options ? currentTime + options : currentTime) : options = currentTime;
		switch (priorityLevel) {
			case 1:
				var timeout = -1;
				break;
			case 2:
				timeout = 250;
				break;
			case 5:
				timeout = 0x3fffffff;
				break;
			case 4:
				timeout = 1e4;
				break;
			default: timeout = 5e3;
		}
		timeout = options + timeout;
		priorityLevel = {
			id: taskIdCounter++,
			callback,
			priorityLevel,
			startTime: options,
			expirationTime: timeout,
			sortIndex: -1
		};
		options > currentTime ? (priorityLevel.sortIndex = options, push(timerQueue, priorityLevel), null === peek(taskQueue) && priorityLevel === peek(timerQueue) && (isHostTimeoutScheduled ? (localClearTimeout(taskTimeoutID), taskTimeoutID = -1) : isHostTimeoutScheduled = !0, requestHostTimeout(handleTimeout, options - currentTime))) : (priorityLevel.sortIndex = timeout, push(taskQueue, priorityLevel), isHostCallbackScheduled || isPerformingWork || (isHostCallbackScheduled = !0, isMessageLoopRunning || (isMessageLoopRunning = !0, schedulePerformWorkUntilDeadline())));
		return priorityLevel;
	};
	exports.unstable_shouldYield = shouldYieldToHost;
	exports.unstable_wrapCallback = function(callback) {
		var parentPriorityLevel = currentPriorityLevel;
		return function() {
			var previousPriorityLevel = currentPriorityLevel;
			currentPriorityLevel = parentPriorityLevel;
			try {
				return callback.apply(this, arguments);
			} finally {
				currentPriorityLevel = previousPriorityLevel;
			}
		};
	};
}));
// node_modules/scheduler/index.js
var require_scheduler = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_scheduler_production();
}));
// node_modules/react/cjs/react.production.js
/**
* @license React
* react.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
	var REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode");
	var REACT_PROFILER_TYPE = Symbol.for("react.profiler");
	var REACT_CONSUMER_TYPE = Symbol.for("react.consumer");
	var REACT_CONTEXT_TYPE = Symbol.for("react.context");
	var REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
	var REACT_SUSPENSE_TYPE = Symbol.for("react.suspense");
	var REACT_MEMO_TYPE = Symbol.for("react.memo");
	var REACT_LAZY_TYPE = Symbol.for("react.lazy");
	var REACT_ACTIVITY_TYPE = Symbol.for("react.activity");
	var REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition");
	var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
	function getIteratorFn(maybeIterable) {
		if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
		maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
		return "function" === typeof maybeIterable ? maybeIterable : null;
	}
	var ReactNoopUpdateQueue = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	};
	var assign = Object.assign;
	var emptyObject = {};
	function Component(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	Component.prototype.isReactComponent = {};
	Component.prototype.setState = function(partialState, callback) {
		if ("object" !== typeof partialState && "function" !== typeof partialState && null != partialState) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, partialState, callback, "setState");
	};
	Component.prototype.forceUpdate = function(callback) {
		this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
	};
	function ComponentDummy() {}
	ComponentDummy.prototype = Component.prototype;
	function PureComponent(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	var pureComponentPrototype = PureComponent.prototype = new ComponentDummy();
	pureComponentPrototype.constructor = PureComponent;
	assign(pureComponentPrototype, Component.prototype);
	pureComponentPrototype.isPureReactComponent = !0;
	var isArrayImpl = Array.isArray;
	function noop() {}
	var ReactSharedInternals = {
		H: null,
		A: null,
		T: null,
		S: null
	};
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	function ReactElement(type, key, props) {
		var refProp = props.ref;
		return {
			$$typeof: REACT_ELEMENT_TYPE,
			type,
			key,
			ref: void 0 !== refProp ? refProp : null,
			props
		};
	}
	function cloneAndReplaceKey(oldElement, newKey) {
		return ReactElement(oldElement.type, newKey, oldElement.props);
	}
	function isValidElement(object) {
		return "object" === typeof object && null !== object && object.$$typeof === REACT_ELEMENT_TYPE;
	}
	function escape(key) {
		var escaperLookup = {
			"=": "=0",
			":": "=2"
		};
		return "$" + key.replace(/[=:]/g, function(match) {
			return escaperLookup[match];
		});
	}
	var userProvidedKeyEscapeRegex = /\/+/g;
	function getElementKey(element, index) {
		return "object" === typeof element && null !== element && null != element.key ? escape("" + element.key) : index.toString(36);
	}
	function resolveThenable(thenable) {
		switch (thenable.status) {
			case "fulfilled": return thenable.value;
			case "rejected": throw thenable.reason;
			default: switch ("string" === typeof thenable.status ? thenable.then(noop, noop) : (thenable.status = "pending", thenable.then(function(fulfilledValue) {
				"pending" === thenable.status && (thenable.status = "fulfilled", thenable.value = fulfilledValue);
			}, function(error) {
				"pending" === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			})), thenable.status) {
				case "fulfilled": return thenable.value;
				case "rejected": throw thenable.reason;
			}
		}
		throw thenable;
	}
	function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
		var type = typeof children;
		if ("undefined" === type || "boolean" === type) children = null;
		var invokeCallback = !1;
		if (null === children) invokeCallback = !0;
		else switch (type) {
			case "bigint":
			case "string":
			case "number":
				invokeCallback = !0;
				break;
			case "object": switch (children.$$typeof) {
				case REACT_ELEMENT_TYPE:
				case REACT_PORTAL_TYPE:
					invokeCallback = !0;
					break;
				case REACT_LAZY_TYPE: return invokeCallback = children._init, mapIntoArray(invokeCallback(children._payload), array, escapedPrefix, nameSoFar, callback);
			}
		}
		if (invokeCallback) return callback = callback(children), invokeCallback = "" === nameSoFar ? "." + getElementKey(children, 0) : nameSoFar, isArrayImpl(callback) ? (escapedPrefix = "", null != invokeCallback && (escapedPrefix = invokeCallback.replace(userProvidedKeyEscapeRegex, "$&/") + "/"), mapIntoArray(callback, array, escapedPrefix, "", function(c) {
			return c;
		})) : null != callback && (isValidElement(callback) && (callback = cloneAndReplaceKey(callback, escapedPrefix + (null == callback.key || children && children.key === callback.key ? "" : ("" + callback.key).replace(userProvidedKeyEscapeRegex, "$&/") + "/") + invokeCallback)), array.push(callback)), 1;
		invokeCallback = 0;
		var nextNamePrefix = "" === nameSoFar ? "." : nameSoFar + ":";
		if (isArrayImpl(children)) for (var i = 0; i < children.length; i++) nameSoFar = children[i], type = nextNamePrefix + getElementKey(nameSoFar, i), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if (i = getIteratorFn(children), "function" === typeof i) for (children = i.call(children), i = 0; !(nameSoFar = children.next()).done;) nameSoFar = nameSoFar.value, type = nextNamePrefix + getElementKey(nameSoFar, i++), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if ("object" === type) {
			if ("function" === typeof children.then) return mapIntoArray(resolveThenable(children), array, escapedPrefix, nameSoFar, callback);
			array = String(children);
			throw Error("Objects are not valid as a React child (found: " + ("[object Object]" === array ? "object with keys {" + Object.keys(children).join(", ") + "}" : array) + "). If you meant to render a collection of children, use an array instead.");
		}
		return invokeCallback;
	}
	function mapChildren(children, func, context) {
		if (null == children) return children;
		var result = [], count = 0;
		mapIntoArray(children, result, "", "", function(child) {
			return func.call(context, child, count++);
		});
		return result;
	}
	function lazyInitializer(payload) {
		if (-1 === payload._status) {
			var thenable = (0, payload._result)();
			thenable.then(function(moduleObject) {
				if (0 === payload._status || -1 === payload._status) payload._status = 1, payload._result = moduleObject, void 0 === thenable.status && (thenable.status = "fulfilled", thenable.value = moduleObject);
			}, function(error) {
				if (0 === payload._status || -1 === payload._status) payload._status = 2, payload._result = error, void 0 === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			});
			-1 === payload._status && (payload._status = 0, payload._result = thenable);
		}
		if (1 === payload._status) return payload._result.default;
		throw payload._result;
	}
	var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
		if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
			var event = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
				error
			});
			if (!window.dispatchEvent(event)) return;
		} else if ("object" === typeof process && "function" === typeof process.emit) {
			process.emit("uncaughtException", error);
			return;
		}
		console.error(error);
	};
	function startTransition(scope) {
		var prevTransition = ReactSharedInternals.T, currentTransition = {};
		currentTransition.types = null !== prevTransition ? prevTransition.types : null;
		ReactSharedInternals.T = currentTransition;
		try {
			var returnValue = scope(), onStartTransitionFinish = ReactSharedInternals.S;
			null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
			"object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && returnValue.then(noop, reportGlobalError);
		} catch (error) {
			reportGlobalError(error);
		} finally {
			null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
		}
	}
	function addTransitionType(type) {
		var transition = ReactSharedInternals.T;
		if (null !== transition) {
			var transitionTypes = transition.types;
			null === transitionTypes ? transition.types = [type] : -1 === transitionTypes.indexOf(type) && transitionTypes.push(type);
		} else startTransition(addTransitionType.bind(null, type));
	}
	var Children = {
		map: mapChildren,
		forEach: function(children, forEachFunc, forEachContext) {
			mapChildren(children, function() {
				forEachFunc.apply(this, arguments);
			}, forEachContext);
		},
		count: function(children) {
			var n = 0;
			mapChildren(children, function() {
				n++;
			});
			return n;
		},
		toArray: function(children) {
			return mapChildren(children, function(child) {
				return child;
			}) || [];
		},
		only: function(children) {
			if (!isValidElement(children)) throw Error("React.Children.only expected to receive a single React element child.");
			return children;
		}
	};
	exports.Activity = REACT_ACTIVITY_TYPE;
	exports.Children = Children;
	exports.Component = Component;
	exports.Fragment = REACT_FRAGMENT_TYPE;
	exports.Profiler = REACT_PROFILER_TYPE;
	exports.PureComponent = PureComponent;
	exports.StrictMode = REACT_STRICT_MODE_TYPE;
	exports.Suspense = REACT_SUSPENSE_TYPE;
	exports.ViewTransition = REACT_VIEW_TRANSITION_TYPE;
	exports.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = ReactSharedInternals;
	exports.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(size) {
			return ReactSharedInternals.H.useMemoCache(size);
		}
	};
	exports.addTransitionType = addTransitionType;
	exports.cache = function(fn) {
		return function() {
			return fn.apply(null, arguments);
		};
	};
	exports.cacheSignal = function() {
		return null;
	};
	exports.cloneElement = function(element, config, children) {
		if (null === element || void 0 === element) throw Error("The argument must be a React element, but you passed " + element + ".");
		var props = assign({}, element.props), key = element.key;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) !hasOwnProperty.call(config, propName) || "key" === propName || "__self" === propName || "__source" === propName || "ref" === propName && void 0 === config.ref || (props[propName] = config[propName]);
		var propName = arguments.length - 2;
		if (1 === propName) props.children = children;
		else if (1 < propName) {
			for (var childArray = Array(propName), i = 0; i < propName; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		return ReactElement(element.type, key, props);
	};
	exports.createContext = function(defaultValue) {
		defaultValue = {
			$$typeof: REACT_CONTEXT_TYPE,
			_currentValue: defaultValue,
			_currentValue2: defaultValue,
			_threadCount: 0,
			Provider: null,
			Consumer: null
		};
		defaultValue.Provider = defaultValue;
		defaultValue.Consumer = {
			$$typeof: REACT_CONSUMER_TYPE,
			_context: defaultValue
		};
		return defaultValue;
	};
	exports.createElement = function(type, config, children) {
		var propName, props = {}, key = null;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) hasOwnProperty.call(config, propName) && "key" !== propName && "__self" !== propName && "__source" !== propName && (props[propName] = config[propName]);
		var childrenLength = arguments.length - 2;
		if (1 === childrenLength) props.children = children;
		else if (1 < childrenLength) {
			for (var childArray = Array(childrenLength), i = 0; i < childrenLength; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		if (type && type.defaultProps) for (propName in childrenLength = type.defaultProps, childrenLength) void 0 === props[propName] && (props[propName] = childrenLength[propName]);
		return ReactElement(type, key, props);
	};
	exports.createRef = function() {
		return { current: null };
	};
	exports.forwardRef = function(render) {
		return {
			$$typeof: REACT_FORWARD_REF_TYPE,
			render
		};
	};
	exports.isValidElement = isValidElement;
	exports.lazy = function(ctor) {
		return {
			$$typeof: REACT_LAZY_TYPE,
			_payload: {
				_status: -1,
				_result: ctor
			},
			_init: lazyInitializer
		};
	};
	exports.memo = function(type, compare) {
		return {
			$$typeof: REACT_MEMO_TYPE,
			type,
			compare: void 0 === compare ? null : compare
		};
	};
	exports.startTransition = startTransition;
	exports.unstable_useCacheRefresh = function() {
		return ReactSharedInternals.H.useCacheRefresh();
	};
	exports.use = function(usable) {
		return ReactSharedInternals.H.use(usable);
	};
	exports.useActionState = function(action, initialState, permalink) {
		return ReactSharedInternals.H.useActionState(action, initialState, permalink);
	};
	exports.useCallback = function(callback, deps) {
		return ReactSharedInternals.H.useCallback(callback, deps);
	};
	exports.useContext = function(Context) {
		return ReactSharedInternals.H.useContext(Context);
	};
	exports.useDebugValue = function() {};
	exports.useDeferredValue = function(value, initialValue) {
		return ReactSharedInternals.H.useDeferredValue(value, initialValue);
	};
	exports.useEffect = function(create, deps) {
		return ReactSharedInternals.H.useEffect(create, deps);
	};
	exports.useEffectEvent = function(callback) {
		return ReactSharedInternals.H.useEffectEvent(callback);
	};
	exports.useId = function() {
		return ReactSharedInternals.H.useId();
	};
	exports.useImperativeHandle = function(ref, create, deps) {
		return ReactSharedInternals.H.useImperativeHandle(ref, create, deps);
	};
	exports.useInsertionEffect = function(create, deps) {
		return ReactSharedInternals.H.useInsertionEffect(create, deps);
	};
	exports.useLayoutEffect = function(create, deps) {
		return ReactSharedInternals.H.useLayoutEffect(create, deps);
	};
	exports.useMemo = function(create, deps) {
		return ReactSharedInternals.H.useMemo(create, deps);
	};
	exports.useOptimistic = function(passthrough, reducer) {
		return ReactSharedInternals.H.useOptimistic(passthrough, reducer);
	};
	exports.useReducer = function(reducer, initialArg, init) {
		return ReactSharedInternals.H.useReducer(reducer, initialArg, init);
	};
	exports.useRef = function(initialValue) {
		return ReactSharedInternals.H.useRef(initialValue);
	};
	exports.useState = function(initialState) {
		return ReactSharedInternals.H.useState(initialState);
	};
	exports.useSyncExternalStore = function(subscribe, getSnapshot, getServerSnapshot) {
		return ReactSharedInternals.H.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
	};
	exports.useTransition = function() {
		return ReactSharedInternals.H.useTransition();
	};
	exports.version = "19.3.1";
}));
// node_modules/react/index.js
var require_react = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_production();
}));
// node_modules/react-dom/cjs/react-dom.production.js
/**
* @license React
* react-dom.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_dom_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var React = require_react();
	function formatProdErrorMessage(code) {
		var url = "https://react.dev/errors/" + code;
		if (1 < arguments.length) {
			url += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var i = 2; i < arguments.length; i++) url += "&args[]=" + encodeURIComponent(arguments[i]);
		}
		return "Minified React error #" + code + "; visit " + url + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function noop() {}
	var Internals = {
		d: {
			f: noop,
			r: function() {
				throw Error(formatProdErrorMessage(522));
			},
			D: noop,
			C: noop,
			L: noop,
			m: noop,
			X: noop,
			S: noop,
			M: noop
		},
		p: 0,
		findDOMNode: null
	};
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_RECOVERABLE_TYPE = Symbol.for("react.recoverable");
	var REACT_OPTIMISTIC_KEY = Symbol.for("react.optimistic_key");
	function createPortal$1(children, containerInfo, implementation) {
		var key = 3 < arguments.length && void 0 !== arguments[3] ? arguments[3] : null;
		return {
			$$typeof: REACT_PORTAL_TYPE,
			key: null == key ? null : key === REACT_OPTIMISTIC_KEY ? REACT_OPTIMISTIC_KEY : "" + key,
			children,
			containerInfo,
			implementation
		};
	}
	var ReactSharedInternals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	function getCrossOriginStringAs(as, input) {
		if ("font" === as) return "";
		if ("string" === typeof input) return "use-credentials" === input ? input : "";
	}
	exports.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = Internals;
	exports.browser = function(reason) {
		return {
			$$typeof: REACT_RECOVERABLE_TYPE,
			_reason: reason
		};
	};
	exports.createPortal = function(children, container) {
		var key = 2 < arguments.length && void 0 !== arguments[2] ? arguments[2] : null;
		if (!container || 1 !== container.nodeType && 9 !== container.nodeType && 11 !== container.nodeType) throw Error(formatProdErrorMessage(299));
		return createPortal$1(children, container, null, key);
	};
	exports.flushSync = function(fn) {
		var previousTransition = ReactSharedInternals.T, previousUpdatePriority = Internals.p;
		try {
			if (ReactSharedInternals.T = null, Internals.p = 2, fn) return fn();
		} finally {
			ReactSharedInternals.T = previousTransition, Internals.p = previousUpdatePriority, Internals.d.f();
		}
	};
	exports.preconnect = function(href, options) {
		"string" === typeof href && (options ? (options = options.crossOrigin, options = "string" === typeof options ? "use-credentials" === options ? options : "" : void 0) : options = null, Internals.d.C(href, options));
	};
	exports.prefetchDNS = function(href) {
		"string" === typeof href && Internals.d.D(href);
	};
	exports.preinit = function(href, options) {
		if ("string" === typeof href && options && "string" === typeof options.as) {
			var as = options.as, crossOrigin = getCrossOriginStringAs(as, options.crossOrigin), integrity = "string" === typeof options.integrity ? options.integrity : void 0, fetchPriority = "string" === typeof options.fetchPriority ? options.fetchPriority : void 0;
			"style" === as ? Internals.d.S(href, "string" === typeof options.precedence ? options.precedence : void 0, {
				crossOrigin,
				integrity,
				fetchPriority
			}) : "script" === as && Internals.d.X(href, {
				crossOrigin,
				integrity,
				fetchPriority,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0
			});
		}
	};
	exports.preinitModule = function(href, options) {
		if ("string" === typeof href) if ("object" === typeof options && null !== options) {
			if (null == options.as || "script" === options.as) {
				var crossOrigin = getCrossOriginStringAs(options.as, options.crossOrigin);
				Internals.d.M(href, {
					crossOrigin,
					integrity: "string" === typeof options.integrity ? options.integrity : void 0,
					nonce: "string" === typeof options.nonce ? options.nonce : void 0,
					fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0
				});
			}
		} else options ?? Internals.d.M(href);
	};
	exports.preload = function(href, options) {
		if ("string" === typeof href && "object" === typeof options && null !== options && "string" === typeof options.as) {
			var as = options.as, crossOrigin = getCrossOriginStringAs(as, options.crossOrigin);
			Internals.d.L(href, as, {
				crossOrigin,
				integrity: "string" === typeof options.integrity ? options.integrity : void 0,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0,
				type: "string" === typeof options.type ? options.type : void 0,
				fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0,
				referrerPolicy: "string" === typeof options.referrerPolicy ? options.referrerPolicy : void 0,
				imageSrcSet: "string" === typeof options.imageSrcSet ? options.imageSrcSet : void 0,
				imageSizes: "string" === typeof options.imageSizes ? options.imageSizes : void 0,
				media: "string" === typeof options.media ? options.media : void 0
			});
		}
	};
	exports.preloadModule = function(href, options) {
		if ("string" === typeof href) if (options) {
			var crossOrigin = getCrossOriginStringAs(options.as, options.crossOrigin);
			Internals.d.m(href, {
				as: "string" === typeof options.as && "script" !== options.as ? options.as : void 0,
				crossOrigin,
				integrity: "string" === typeof options.integrity ? options.integrity : void 0,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0,
				fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0
			});
		} else Internals.d.m(href);
	};
	exports.requestFormReset = function(form) {
		Internals.d.r(form);
	};
	exports.unstable_batchedUpdates = function(fn, a) {
		return fn(a);
	};
	exports.useFormState = function(action, initialState, permalink) {
		return ReactSharedInternals.H.useFormState(action, initialState, permalink);
	};
	exports.useFormStatus = function() {
		return ReactSharedInternals.H.useHostTransitionStatus();
	};
	exports.version = "19.3.1";
}));
// node_modules/react-dom/index.js
var require_react_dom = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	function checkDCE() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") return;
		try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
		} catch (err) {
			console.error(err);
		}
	}
	checkDCE();
	module.exports = require_react_dom_production();
}));
// node_modules/react-dom/cjs/react-dom-client.production.js
/**
* @license React
* react-dom-client.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_dom_client_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scheduler = require_scheduler();
	var React = require_react();
	var ReactDOM = require_react_dom();
	function formatProdErrorMessage(code) {
		var url = "https://react.dev/errors/" + code;
		if (1 < arguments.length) {
			url += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var i = 2; i < arguments.length; i++) url += "&args[]=" + encodeURIComponent(arguments[i]);
		}
		return "Minified React error #" + code + "; visit " + url + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function isValidContainer(node) {
		return !(!node || 1 !== node.nodeType && 9 !== node.nodeType && 11 !== node.nodeType);
	}
	function getNearestMountedFiber(fiber) {
		for (var node = fiber, nextNode = node; nextNode && !nextNode.alternate;) node = nextNode, 0 !== (node.flags & 4098) && (fiber = node.return), nextNode = node.return;
		for (; node.return;) node = node.return;
		return 3 === node.tag ? fiber : null;
	}
	function getSuspenseInstanceFromFiber(fiber) {
		if (13 === fiber.tag) {
			var suspenseState = fiber.memoizedState;
			null === suspenseState && (fiber = fiber.alternate, null !== fiber && (suspenseState = fiber.memoizedState));
			if (null !== suspenseState) return suspenseState.dehydrated;
		}
		return null;
	}
	function getActivityInstanceFromFiber(fiber) {
		if (31 === fiber.tag) {
			var activityState = fiber.memoizedState;
			null === activityState && (fiber = fiber.alternate, null !== fiber && (activityState = fiber.memoizedState));
			if (null !== activityState) return activityState.dehydrated;
		}
		return null;
	}
	function assertIsMounted(fiber) {
		if (getNearestMountedFiber(fiber) !== fiber) throw Error(formatProdErrorMessage(188));
	}
	function findCurrentFiberUsingSlowPath(fiber) {
		var alternate = fiber.alternate;
		if (!alternate) {
			alternate = getNearestMountedFiber(fiber);
			if (null === alternate) throw Error(formatProdErrorMessage(188));
			return alternate !== fiber ? null : fiber;
		}
		for (var a = fiber, b = alternate;;) {
			var parentA = a.return;
			if (null === parentA) break;
			var parentB = parentA.alternate;
			if (null === parentB) {
				b = parentA.return;
				if (null !== b) {
					a = b;
					continue;
				}
				break;
			}
			if (parentA.child === parentB.child) {
				for (parentB = parentA.child; parentB;) {
					if (parentB === a) return assertIsMounted(parentA), fiber;
					if (parentB === b) return assertIsMounted(parentA), alternate;
					parentB = parentB.sibling;
				}
				throw Error(formatProdErrorMessage(188));
			}
			if (a.return !== b.return) a = parentA, b = parentB;
			else {
				for (var didFindChild = !1, child$0 = parentA.child; child$0;) {
					if (child$0 === a) {
						didFindChild = !0;
						a = parentA;
						b = parentB;
						break;
					}
					if (child$0 === b) {
						didFindChild = !0;
						b = parentA;
						a = parentB;
						break;
					}
					child$0 = child$0.sibling;
				}
				if (!didFindChild) {
					for (child$0 = parentB.child; child$0;) {
						if (child$0 === a) {
							didFindChild = !0;
							a = parentB;
							b = parentA;
							break;
						}
						if (child$0 === b) {
							didFindChild = !0;
							b = parentB;
							a = parentA;
							break;
						}
						child$0 = child$0.sibling;
					}
					if (!didFindChild) throw Error(formatProdErrorMessage(189));
				}
			}
			if (a.alternate !== b) throw Error(formatProdErrorMessage(190));
		}
		if (3 !== a.tag) throw Error(formatProdErrorMessage(188));
		return a.stateNode.current === a ? fiber : alternate;
	}
	function findCurrentHostFiberImpl(node) {
		var tag = node.tag;
		if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return node;
		for (node = node.child; null !== node;) {
			tag = findCurrentHostFiberImpl(node);
			if (null !== tag) return tag;
			node = node.sibling;
		}
		return null;
	}
	function traverseVisibleInstancesAndTextInstances(child, searchWithinHosts, fn, a, b, c) {
		for (; null !== child;) {
			if ((5 === child.tag || 27 === child.tag || 6 === child.tag) && fn(child, a, b, c) || (22 !== child.tag || null === child.memoizedState) && (searchWithinHosts || 5 !== child.tag && 27 !== child.tag) && traverseVisibleInstancesAndTextInstances(child.child, searchWithinHosts, fn, a, b, c)) return !0;
			child = child.sibling;
		}
		return !1;
	}
	function getFragmentParentInstanceOrContainerFiber(fiber) {
		for (fiber = fiber.return; null !== fiber;) {
			if (3 === fiber.tag || 5 === fiber.tag || 27 === fiber.tag) return fiber;
			fiber = fiber.return;
		}
		return null;
	}
	function fiberIsPortaledIntoHost(fiber) {
		var foundPortalParent = !1;
		for (fiber = fiber.return; null !== fiber;) {
			4 === fiber.tag && (foundPortalParent = !0);
			if (3 === fiber.tag || 5 === fiber.tag || 27 === fiber.tag) break;
			fiber = fiber.return;
		}
		return foundPortalParent;
	}
	function getFragmentInstanceOrTextInstanceSiblings(fiber) {
		var result = [null, null], parentHostFiber = getFragmentParentInstanceOrContainerFiber(fiber);
		if (null === parentHostFiber) return result;
		findFragmentInstanceOrTextInstanceSiblings(result, fiber, parentHostFiber.child, { foundSelf: !1 });
		return result;
	}
	function findFragmentInstanceOrTextInstanceSiblings(result, self, child, state) {
		for (; null !== child;) {
			if (child === self) state.foundSelf = !0;
			else if (5 === child.tag || 27 === child.tag || 6 === child.tag) {
				if (state.foundSelf) return result[1] = child, !0;
				result[0] = child;
			} else if ((22 !== child.tag || null === child.memoizedState) && findFragmentInstanceOrTextInstanceSiblings(result, self, child.child, state)) return !0;
			child = child.sibling;
		}
		return !1;
	}
	function getInstanceFromHostFiber(fiber) {
		switch (fiber.tag) {
			case 5:
			case 27:
			case 6: return fiber.stateNode;
			case 3: return fiber.stateNode.containerInfo;
			default: throw Error(formatProdErrorMessage(559));
		}
	}
	var searchTarget = null;
	var searchBoundary = null;
	function isFiberPrecedingCheck(child, target, boundary) {
		return child === boundary ? !0 : child === target ? (searchTarget = child, !0) : !1;
	}
	function isFiberFollowingCheck(child, target, boundary) {
		return child === boundary ? (searchBoundary = child, !1) : child === target ? (null !== searchBoundary && (searchTarget = child), !0) : !1;
	}
	function getParentForFragmentAncestors(inst) {
		if (null === inst) return null;
		do
			inst = null === inst ? null : inst.return;
		while (inst && 5 !== inst.tag && 27 !== inst.tag && 3 !== inst.tag);
		return inst ? inst : null;
	}
	function getLowestCommonAncestor(instA, instB, getParent) {
		for (var depthA = 0, tempA = instA; tempA; tempA = getParent(tempA)) depthA++;
		tempA = 0;
		for (var tempB = instB; tempB; tempB = getParent(tempB)) tempA++;
		for (; 0 < depthA - tempA;) instA = getParent(instA), depthA--;
		for (; 0 < tempA - depthA;) instB = getParent(instB), tempA--;
		for (; depthA--;) {
			if (instA === instB || null !== instB && instA === instB.alternate) return instA;
			instA = getParent(instA);
			instB = getParent(instB);
		}
		return null;
	}
	var assign = Object.assign;
	var REACT_LEGACY_ELEMENT_TYPE = Symbol.for("react.element");
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
	var REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode");
	var REACT_PROFILER_TYPE = Symbol.for("react.profiler");
	var REACT_CONSUMER_TYPE = Symbol.for("react.consumer");
	var REACT_CONTEXT_TYPE = Symbol.for("react.context");
	var REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
	var REACT_SUSPENSE_TYPE = Symbol.for("react.suspense");
	var REACT_SUSPENSE_LIST_TYPE = Symbol.for("react.suspense_list");
	var REACT_MEMO_TYPE = Symbol.for("react.memo");
	var REACT_LAZY_TYPE = Symbol.for("react.lazy");
	var REACT_ACTIVITY_TYPE = Symbol.for("react.activity");
	var REACT_LEGACY_HIDDEN_TYPE = Symbol.for("react.legacy_hidden");
	var REACT_MEMO_CACHE_SENTINEL = Symbol.for("react.memo_cache_sentinel");
	var REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition");
	var REACT_RECOVERABLE_TYPE = Symbol.for("react.recoverable");
	var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
	function getIteratorFn(maybeIterable) {
		if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
		maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
		return "function" === typeof maybeIterable ? maybeIterable : null;
	}
	var REACT_CLIENT_REFERENCE = Symbol.for("react.client.reference");
	function getComponentNameFromType(type) {
		if (null == type) return null;
		if ("function" === typeof type) return type.$$typeof === REACT_CLIENT_REFERENCE ? null : type.displayName || type.name || null;
		if ("string" === typeof type) return type;
		switch (type) {
			case REACT_FRAGMENT_TYPE: return "Fragment";
			case REACT_PROFILER_TYPE: return "Profiler";
			case REACT_STRICT_MODE_TYPE: return "StrictMode";
			case REACT_SUSPENSE_TYPE: return "Suspense";
			case REACT_SUSPENSE_LIST_TYPE: return "SuspenseList";
			case REACT_ACTIVITY_TYPE: return "Activity";
			case REACT_VIEW_TRANSITION_TYPE: return "ViewTransition";
		}
		if ("object" === typeof type) switch (type.$$typeof) {
			case REACT_PORTAL_TYPE: return "Portal";
			case REACT_CONTEXT_TYPE: return type.displayName || "Context";
			case REACT_CONSUMER_TYPE: return (type._context.displayName || "Context") + ".Consumer";
			case REACT_FORWARD_REF_TYPE:
				var innerType = type.render;
				type = type.displayName;
				type || (type = innerType.displayName || innerType.name || "", type = "" !== type ? "ForwardRef(" + type + ")" : "ForwardRef");
				return type;
			case REACT_MEMO_TYPE: return innerType = type.displayName || null, null !== innerType ? innerType : getComponentNameFromType(type.type) || "Memo";
			case REACT_LAZY_TYPE:
				innerType = type._payload;
				type = type._init;
				try {
					return getComponentNameFromType(type(innerType));
				} catch (x) {}
		}
		return null;
	}
	var isArrayImpl = Array.isArray;
	var ReactSharedInternals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	var ReactDOMSharedInternals = ReactDOM.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	var sharedNotPendingObject = {
		pending: !1,
		data: null,
		method: null,
		action: null
	};
	var valueStack = [];
	var index = -1;
	function createCursor(defaultValue) {
		return { current: defaultValue };
	}
	function pop(cursor) {
		0 > index || (cursor.current = valueStack[index], valueStack[index] = null, index--);
	}
	function push(cursor, value) {
		index++;
		valueStack[index] = cursor.current;
		cursor.current = value;
	}
	var contextStackCursor = createCursor(null);
	var contextFiberStackCursor = createCursor(null);
	var rootInstanceStackCursor = createCursor(null);
	var hostTransitionProviderCursor = createCursor(null);
	function pushHostContainer(fiber, nextRootInstance) {
		push(rootInstanceStackCursor, nextRootInstance);
		push(contextFiberStackCursor, fiber);
		push(contextStackCursor, null);
		switch (nextRootInstance.nodeType) {
			case 9:
			case 11:
				fiber = (fiber = nextRootInstance.documentElement) ? (fiber = fiber.namespaceURI) ? getOwnHostContext(fiber) : 0 : 0;
				break;
			default: if (fiber = nextRootInstance.tagName, nextRootInstance = nextRootInstance.namespaceURI) nextRootInstance = getOwnHostContext(nextRootInstance), fiber = getChildHostContextProd(nextRootInstance, fiber);
			else switch (fiber) {
				case "svg":
					fiber = 1;
					break;
				case "math":
					fiber = 2;
					break;
				default: fiber = 0;
			}
		}
		pop(contextStackCursor);
		push(contextStackCursor, fiber);
	}
	function popHostContainer() {
		pop(contextStackCursor);
		pop(contextFiberStackCursor);
		pop(rootInstanceStackCursor);
	}
	function pushHostContext(fiber) {
		var stateHook = fiber.memoizedState;
		null !== stateHook && (HostTransitionContext._currentValue = stateHook.memoizedState, push(hostTransitionProviderCursor, fiber));
		stateHook = contextStackCursor.current;
		var JSCompiler_inline_result = getChildHostContextProd(stateHook, fiber.type);
		stateHook !== JSCompiler_inline_result && (push(contextFiberStackCursor, fiber), push(contextStackCursor, JSCompiler_inline_result));
	}
	function popHostContext(fiber) {
		contextFiberStackCursor.current === fiber && (pop(contextStackCursor), pop(contextFiberStackCursor));
		hostTransitionProviderCursor.current === fiber && (pop(hostTransitionProviderCursor), HostTransitionContext._currentValue = sharedNotPendingObject);
	}
	var prefix;
	var suffix;
	function describeBuiltInComponentFrame(name) {
		if (void 0 === prefix) try {
			throw Error();
		} catch (x) {
			var match = x.stack.trim().match(/\n( *(at )?)/);
			prefix = match && match[1] || "";
			suffix = -1 < x.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < x.stack.indexOf("@") ? "@unknown:0:0" : "";
		}
		return "\n" + prefix + name + suffix;
	}
	var reentry = !1;
	function describeNativeComponentFrame(fn, construct) {
		if (!fn || reentry) return "";
		reentry = !0;
		var previousPrepareStackTrace = Error.prepareStackTrace;
		Error.prepareStackTrace = void 0;
		try {
			var RunInRootFrame = { DetermineComponentFrameRoot: function() {
				try {
					if (construct) {
						var Fake = function() {
							throw Error();
						};
						Object.defineProperty(Fake.prototype, "props", { set: function() {
							throw Error();
						} });
						if ("object" === typeof Reflect && Reflect.construct) {
							try {
								Reflect.construct(Fake, []);
							} catch (x) {
								var control = x;
							}
							Reflect.construct(fn, [], Fake);
						} else {
							try {
								Fake.call();
							} catch (x$1) {
								control = x$1;
							}
							Fake = !1;
							try {
								var prevProps = Object.getOwnPropertyDescriptor(fn.prototype, "props");
								Object.defineProperty(fn.prototype, "props", {
									configurable: !0,
									set: function() {
										throw Error();
									}
								});
								Fake = !0;
								new fn();
							} finally {
								Fake && (void 0 !== prevProps ? Object.defineProperty(fn.prototype, "props", prevProps) : delete fn.prototype.props);
							}
						}
					} else {
						try {
							throw Error();
						} catch (x$2) {
							control = x$2;
						}
						(Fake = fn()) && "function" === typeof Fake.catch && Fake.catch(function() {});
					}
				} catch (sample) {
					if (sample && control && "string" === typeof sample.stack) return [sample.stack, control.stack];
				}
				return [null, null];
			} };
			RunInRootFrame.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
			var namePropDescriptor = Object.getOwnPropertyDescriptor(RunInRootFrame.DetermineComponentFrameRoot, "name");
			namePropDescriptor && namePropDescriptor.configurable && Object.defineProperty(RunInRootFrame.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
			var _RunInRootFrame$Deter = RunInRootFrame.DetermineComponentFrameRoot(), sampleStack = _RunInRootFrame$Deter[0], controlStack = _RunInRootFrame$Deter[1];
			if (sampleStack && controlStack) {
				var sampleLines = sampleStack.split("\n"), controlLines = controlStack.split("\n");
				for (namePropDescriptor = RunInRootFrame = 0; RunInRootFrame < sampleLines.length && !sampleLines[RunInRootFrame].includes("DetermineComponentFrameRoot");) RunInRootFrame++;
				for (; namePropDescriptor < controlLines.length && !controlLines[namePropDescriptor].includes("DetermineComponentFrameRoot");) namePropDescriptor++;
				if (RunInRootFrame === sampleLines.length || namePropDescriptor === controlLines.length) for (RunInRootFrame = sampleLines.length - 1, namePropDescriptor = controlLines.length - 1; 1 <= RunInRootFrame && 0 <= namePropDescriptor && sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor];) namePropDescriptor--;
				for (; 1 <= RunInRootFrame && 0 <= namePropDescriptor; RunInRootFrame--, namePropDescriptor--) if (sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
					if (1 !== RunInRootFrame || 1 !== namePropDescriptor) do
						if (RunInRootFrame--, namePropDescriptor--, 0 > namePropDescriptor || sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
							var frame = "\n" + sampleLines[RunInRootFrame].replace(" at new ", " at ");
							fn.displayName && frame.includes("<anonymous>") && (frame = frame.replace("<anonymous>", fn.displayName));
							return frame;
						}
					while (1 <= RunInRootFrame && 0 <= namePropDescriptor);
					break;
				}
			}
		} finally {
			reentry = !1, Error.prepareStackTrace = previousPrepareStackTrace;
		}
		return (previousPrepareStackTrace = fn ? fn.displayName || fn.name : "") ? describeBuiltInComponentFrame(previousPrepareStackTrace) : "";
	}
	function describeFiber(fiber, childFiber) {
		switch (fiber.tag) {
			case 26:
			case 27:
			case 5: return describeBuiltInComponentFrame(fiber.type);
			case 16: return describeBuiltInComponentFrame("Lazy");
			case 13: return fiber.child !== childFiber && null !== childFiber ? describeBuiltInComponentFrame("Suspense Fallback") : describeBuiltInComponentFrame("Suspense");
			case 19: return describeBuiltInComponentFrame("SuspenseList");
			case 0:
			case 15: return describeNativeComponentFrame(fiber.type, !1);
			case 11: return describeNativeComponentFrame(fiber.type.render, !1);
			case 1: return describeNativeComponentFrame(fiber.type, !0);
			case 31: return describeBuiltInComponentFrame("Activity");
			case 30: return describeBuiltInComponentFrame("ViewTransition");
			default: return "";
		}
	}
	function getStackByFiberInDevAndProd(workInProgress) {
		try {
			var info = "", previous = null;
			do
				info += describeFiber(workInProgress, previous), previous = workInProgress, workInProgress = workInProgress.return;
			while (workInProgress);
			return info;
		} catch (x) {
			return "\nError generating stack: " + x.message + "\n" + x.stack;
		}
	}
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	var scheduleCallback$3 = Scheduler.unstable_scheduleCallback;
	var cancelCallback$1 = Scheduler.unstable_cancelCallback;
	var shouldYield = Scheduler.unstable_shouldYield;
	var requestPaint = Scheduler.unstable_requestPaint;
	var now = Scheduler.unstable_now;
	var getCurrentPriorityLevel = Scheduler.unstable_getCurrentPriorityLevel;
	var ImmediatePriority = Scheduler.unstable_ImmediatePriority;
	var UserBlockingPriority = Scheduler.unstable_UserBlockingPriority;
	var NormalPriority$1 = Scheduler.unstable_NormalPriority;
	var LowPriority = Scheduler.unstable_LowPriority;
	var IdlePriority = Scheduler.unstable_IdlePriority;
	var log$1 = Scheduler.log;
	var unstable_setDisableYieldValue = Scheduler.unstable_setDisableYieldValue;
	var rendererID = null;
	var injectedHook = null;
	function setIsStrictModeForDevtools(newIsStrictMode) {
		"function" === typeof log$1 && unstable_setDisableYieldValue(newIsStrictMode);
		if (injectedHook && "function" === typeof injectedHook.setStrictMode) try {
			injectedHook.setStrictMode(rendererID, newIsStrictMode);
		} catch (err) {}
	}
	var clz32 = Math.clz32 ? Math.clz32 : clz32Fallback;
	var log = Math.log;
	var LN2 = Math.LN2;
	function clz32Fallback(x) {
		x >>>= 0;
		return 0 === x ? 32 : 31 - (log(x) / LN2 | 0) | 0;
	}
	var nextTransitionUpdateLane = 256;
	var nextTransitionDeferredLane = 262144;
	var nextRetryLane = 4194304;
	function getHighestPriorityLanes(lanes) {
		var pendingSyncLanes = lanes & 42;
		if (0 !== pendingSyncLanes) return pendingSyncLanes;
		switch (lanes & -lanes) {
			case 1: return 1;
			case 2: return 2;
			case 4: return 4;
			case 8: return 8;
			case 16: return 16;
			case 32: return 32;
			case 64: return 64;
			case 128: return 128;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072: return lanes & -lanes;
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return lanes & 3932160;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return lanes & 62914560;
			case 67108864: return 67108864;
			case 0x8000000: return 0x8000000;
			case 268435456: return 268435456;
			case 536870912: return 536870912;
			case 0x40000000: return 0;
			default: return lanes;
		}
	}
	function getNextLanes(root, wipLanes, rootHasPendingCommit) {
		var pendingLanes = root.pendingLanes;
		if (0 === pendingLanes) return 0;
		var nextLanes = 0, suspendedLanes = root.suspendedLanes, pingedLanes = root.pingedLanes;
		root = root.warmLanes;
		var nonIdlePendingLanes = pendingLanes & 0x7ffffff;
		0 !== nonIdlePendingLanes ? (pendingLanes = nonIdlePendingLanes & ~suspendedLanes, 0 !== pendingLanes ? nextLanes = getHighestPriorityLanes(pendingLanes) : (pingedLanes &= nonIdlePendingLanes, 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = nonIdlePendingLanes & ~root, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))))) : (nonIdlePendingLanes = pendingLanes & ~suspendedLanes, 0 !== nonIdlePendingLanes ? nextLanes = getHighestPriorityLanes(nonIdlePendingLanes) : 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = pendingLanes & ~root, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))));
		return 0 === nextLanes ? 0 : 0 !== wipLanes && wipLanes !== nextLanes && 0 === (wipLanes & suspendedLanes) && (suspendedLanes = nextLanes & -nextLanes, rootHasPendingCommit = wipLanes & -wipLanes, suspendedLanes >= rootHasPendingCommit || 32 === suspendedLanes && 0 !== (rootHasPendingCommit & 4194048)) ? wipLanes : nextLanes;
	}
	function checkIfRootIsPrerendering(root, renderLanes) {
		return 0 === (root.pendingLanes & ~(root.suspendedLanes & ~root.pingedLanes) & renderLanes);
	}
	function getEntangledLanes(root, renderLanes) {
		0 !== (renderLanes & 8) && (renderLanes |= renderLanes & 32);
		var allEntangledLanes = root.entangledLanes;
		if (0 !== allEntangledLanes) for (root = root.entanglements, allEntangledLanes &= renderLanes; 0 < allEntangledLanes;) {
			var index$4 = 31 - clz32(allEntangledLanes), lane = 1 << index$4;
			renderLanes |= root[index$4];
			allEntangledLanes &= ~lane;
		}
		return renderLanes;
	}
	function computeExpirationTime(lane, currentTime) {
		switch (lane) {
			case 1:
			case 2:
			case 4:
			case 8:
			case 64: return currentTime + 250;
			case 16:
			case 32:
			case 128:
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return currentTime + 5e3;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return -1;
			case 67108864:
			case 0x8000000:
			case 268435456:
			case 536870912:
			case 0x40000000: return -1;
			default: return -1;
		}
	}
	function claimNextRetryLane() {
		var lane = nextRetryLane;
		nextRetryLane <<= 1;
		0 === (nextRetryLane & 62914560) && (nextRetryLane = 4194304);
		return lane;
	}
	function createLaneMap(initial) {
		for (var laneMap = [], i = 0; 31 > i; i++) laneMap.push(initial);
		return laneMap;
	}
	function markRootUpdated$1(root, updateLane) {
		root.pendingLanes |= updateLane;
		268435456 !== updateLane && (root.suspendedLanes = 0, root.pingedLanes = 0, root.warmLanes = 0);
	}
	function markRootFinished(root, finishedLanes, remainingLanes, spawnedLane, updatedLanes, suspendedRetryLanes) {
		var previouslyPendingLanes = root.pendingLanes;
		root.pendingLanes = remainingLanes;
		root.suspendedLanes = 0;
		root.pingedLanes = 0;
		root.warmLanes = 0;
		root.expiredLanes &= remainingLanes;
		root.entangledLanes &= remainingLanes;
		root.errorRecoveryDisabledLanes &= remainingLanes;
		root.shellSuspendCounter = 0;
		var entanglements = root.entanglements, expirationTimes = root.expirationTimes, hiddenUpdates = root.hiddenUpdates;
		for (remainingLanes = previouslyPendingLanes & ~remainingLanes; 0 < remainingLanes;) {
			var index$7 = 31 - clz32(remainingLanes), lane = 1 << index$7;
			entanglements[index$7] = 0;
			expirationTimes[index$7] = -1;
			var hiddenUpdatesForLane = hiddenUpdates[index$7];
			if (null !== hiddenUpdatesForLane) for (hiddenUpdates[index$7] = null, index$7 = 0; index$7 < hiddenUpdatesForLane.length; index$7++) {
				var update = hiddenUpdatesForLane[index$7];
				null !== update && (update.lane &= -536870913);
			}
			remainingLanes &= ~lane;
		}
		0 !== spawnedLane && markSpawnedDeferredLane(root, spawnedLane, 0);
		0 !== suspendedRetryLanes && 0 === updatedLanes && 0 !== root.tag && (root.suspendedLanes |= suspendedRetryLanes & ~(previouslyPendingLanes & ~finishedLanes));
	}
	function markSpawnedDeferredLane(root, spawnedLane, entangledLanes) {
		root.pendingLanes |= spawnedLane;
		root.suspendedLanes &= ~spawnedLane;
		var spawnedLaneIndex = 31 - clz32(spawnedLane);
		root.entangledLanes |= spawnedLane;
		root.entanglements[spawnedLaneIndex] = root.entanglements[spawnedLaneIndex] | 0x40000000 | entangledLanes & 261930;
	}
	function markRootEntangled(root, entangledLanes) {
		var rootEntangledLanes = root.entangledLanes |= entangledLanes;
		for (root = root.entanglements; rootEntangledLanes;) {
			var index$8 = 31 - clz32(rootEntangledLanes), lane = 1 << index$8;
			lane & entangledLanes | root[index$8] & entangledLanes && (root[index$8] |= entangledLanes);
			rootEntangledLanes &= ~lane;
		}
	}
	function getBumpedLaneForHydration(root, renderLanes) {
		var renderLane = renderLanes & -renderLanes;
		renderLane = 0 !== (renderLane & 42) ? 1 : getBumpedLaneForHydrationByLane(renderLane);
		return 0 !== (renderLane & (root.suspendedLanes | renderLanes)) ? 0 : renderLane;
	}
	function getBumpedLaneForHydrationByLane(lane) {
		switch (lane) {
			case 2:
				lane = 1;
				break;
			case 8:
				lane = 4;
				break;
			case 32:
				lane = 16;
				break;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152:
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432:
				lane = 128;
				break;
			case 268435456:
				lane = 0x8000000;
				break;
			default: lane = 0;
		}
		return lane;
	}
	function lanesToEventPriority(lanes) {
		lanes &= -lanes;
		return 2 < lanes ? 8 < lanes ? 0 !== (lanes & 0x7ffffff) ? 32 : 268435456 : 8 : 2;
	}
	function resolveUpdatePriority() {
		var updatePriority = ReactDOMSharedInternals.p;
		if (0 !== updatePriority) return updatePriority;
		updatePriority = window.event;
		return void 0 === updatePriority ? 32 : getEventPriority(updatePriority.type);
	}
	function runWithPriority(priority, fn) {
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			return ReactDOMSharedInternals.p = priority, fn();
		} finally {
			ReactDOMSharedInternals.p = previousPriority;
		}
	}
	var randomKey = Math.random().toString(36).slice(2);
	var internalInstanceKey = "__reactFiber$" + randomKey;
	var internalPropsKey = "__reactProps$" + randomKey;
	var internalContainerInstanceKey = "__reactContainer$" + randomKey;
	var internalEventHandlersKey = "__reactEvents$" + randomKey;
	var internalEventHandlerListenersKey = "__reactListeners$" + randomKey;
	var internalEventHandlesSetKey = "__reactHandles$" + randomKey;
	var internalRootNodeResourcesKey = "__reactResources$" + randomKey;
	var internalHoistableMarker = "__reactMarker$" + randomKey;
	var internalLoadPendingKey = "__reactLoad$" + randomKey;
	function detachDeletedInstance(node) {
		delete node[internalInstanceKey];
		delete node[internalPropsKey];
		delete node[internalEventHandlerListenersKey];
		delete node[internalEventHandlesSetKey];
	}
	function getClosestInstanceFromNode(targetNode) {
		var targetInst;
		if (targetInst = targetNode[internalInstanceKey]) return targetInst;
		for (var parentNode = targetNode.parentNode; parentNode;) {
			if (targetInst = parentNode[internalContainerInstanceKey] || parentNode[internalInstanceKey]) {
				parentNode = targetInst.alternate;
				if (null !== targetInst.child || null !== parentNode && null !== parentNode.child) for (targetNode = getParentHydrationBoundary(targetNode); null !== targetNode;) {
					if (parentNode = targetNode[internalInstanceKey]) return parentNode;
					targetNode = getParentHydrationBoundary(targetNode);
				}
				return targetInst;
			}
			targetNode = parentNode;
			parentNode = targetNode.parentNode;
		}
		return null;
	}
	function getInstanceFromNode(node) {
		if (node = node[internalInstanceKey] || node[internalContainerInstanceKey]) {
			var tag = node.tag;
			if (5 === tag || 6 === tag || 13 === tag || 31 === tag || 26 === tag || 27 === tag || 3 === tag) return node;
		}
		return null;
	}
	function getNodeFromInstance(inst) {
		var tag = inst.tag;
		if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return inst.stateNode;
		throw Error(formatProdErrorMessage(33));
	}
	function getResourcesFromRoot(root) {
		var resources = root[internalRootNodeResourcesKey];
		resources || (resources = root[internalRootNodeResourcesKey] = {
			hoistableStyles: /* @__PURE__ */ new Map(),
			hoistableScripts: /* @__PURE__ */ new Map()
		});
		return resources;
	}
	function markNodeAsHoistable(node) {
		node[internalHoistableMarker] = !0;
	}
	function clearPendingLoadOnNode(node) {
		node[internalLoadPendingKey] = void 0;
	}
	var allNativeEvents = /* @__PURE__ */ new Set();
	var registrationNameDependencies = {};
	function registerTwoPhaseEvent(registrationName, dependencies) {
		registerDirectEvent(registrationName, dependencies);
		registerDirectEvent(registrationName + "Capture", dependencies);
	}
	function registerDirectEvent(registrationName, dependencies) {
		registrationNameDependencies[registrationName] = dependencies;
		for (registrationName = 0; registrationName < dependencies.length; registrationName++) allNativeEvents.add(dependencies[registrationName]);
	}
	var VALID_ATTRIBUTE_NAME_REGEX = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$");
	var illegalAttributeNameCache = {};
	var validatedAttributeNameCache = {};
	function isAttributeNameSafe(attributeName) {
		if (hasOwnProperty.call(validatedAttributeNameCache, attributeName)) return !0;
		if (hasOwnProperty.call(illegalAttributeNameCache, attributeName)) return !1;
		if (VALID_ATTRIBUTE_NAME_REGEX.test(attributeName)) return validatedAttributeNameCache[attributeName] = !0;
		illegalAttributeNameCache[attributeName] = !0;
		return !1;
	}
	var viewTransitionMutationContext = !1;
	function pushMutationContext() {
		var prev = viewTransitionMutationContext;
		viewTransitionMutationContext = !1;
		return prev;
	}
	function setValueForAttribute(node, name, value) {
		if (isAttributeNameSafe(name)) if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
					node.removeAttribute(name);
					return;
				case "boolean":
					var prefix$10 = name.toLowerCase().slice(0, 5);
					if ("data-" !== prefix$10 && "aria-" !== prefix$10) {
						node.removeAttribute(name);
						return;
					}
			}
			node.setAttribute(name, value);
		}
	}
	function setValueForKnownAttribute(node, name, value) {
		if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					node.removeAttribute(name);
					return;
			}
			node.setAttribute(name, value);
		}
	}
	function setValueForNamespacedAttribute(node, namespace, name, value) {
		if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					node.removeAttribute(name);
					return;
			}
			node.setAttributeNS(namespace, name, value);
		}
	}
	function getToStringValue(value) {
		switch (typeof value) {
			case "bigint":
			case "boolean":
			case "number":
			case "string":
			case "undefined": return value;
			case "object": return value;
			default: return "";
		}
	}
	function isCheckable(elem) {
		var type = elem.type;
		return (elem = elem.nodeName) && "input" === elem.toLowerCase() && ("checkbox" === type || "radio" === type);
	}
	function trackValueOnNode(node, valueField, currentValue) {
		var descriptor = Object.getOwnPropertyDescriptor(node.constructor.prototype, valueField);
		if (!node.hasOwnProperty(valueField) && "undefined" !== typeof descriptor && "function" === typeof descriptor.get && "function" === typeof descriptor.set) {
			var get = descriptor.get, set = descriptor.set;
			Object.defineProperty(node, valueField, {
				configurable: !0,
				get: function() {
					return get.call(this);
				},
				set: function(value) {
					currentValue = "" + value;
					set.call(this, value);
				}
			});
			Object.defineProperty(node, valueField, { enumerable: descriptor.enumerable });
			return {
				getValue: function() {
					return currentValue;
				},
				setValue: function(value) {
					currentValue = "" + value;
				},
				stopTracking: function() {
					node._valueTracker = null;
					delete node[valueField];
				}
			};
		}
	}
	function track(node) {
		if (!node._valueTracker) {
			var valueField = isCheckable(node) ? "checked" : "value";
			node._valueTracker = trackValueOnNode(node, valueField, "" + node[valueField]);
		}
	}
	function updateValueIfChanged(node) {
		if (!node) return !1;
		var tracker = node._valueTracker;
		if (!tracker) return !0;
		var lastValue = tracker.getValue();
		var value = "";
		node && (value = isCheckable(node) ? node.checked ? "true" : "false" : node.value);
		node = value;
		return node !== lastValue ? (tracker.setValue(node), !0) : !1;
	}
	var escapeSelectorAttributeValueInsideDoubleQuotesRegex = /[\n"\\]/g;
	function escapeSelectorAttributeValueInsideDoubleQuotes(value) {
		return value.replace(escapeSelectorAttributeValueInsideDoubleQuotesRegex, function(ch) {
			return "\\" + ch.charCodeAt(0).toString(16) + " ";
		});
	}
	function updateInput(element, value, defaultValue, lastDefaultValue, checked, defaultChecked, type, name) {
		element.name = "";
		null != type && "function" !== typeof type && "symbol" !== typeof type && "boolean" !== typeof type ? element.type = type : element.removeAttribute("type");
		if (null != value) if ("number" === type) {
			if (0 === value && "" === element.value || element.value != value) element.value = "" + getToStringValue(value);
		} else element.value !== "" + getToStringValue(value) && (element.value = "" + getToStringValue(value));
		else "submit" !== type && "reset" !== type || element.removeAttribute("value");
		null != value ? "number" === type && element.value == value ? setDefaultValue(element, getToStringValue(element.value)) : setDefaultValue(element, getToStringValue(value)) : null != defaultValue ? setDefaultValue(element, getToStringValue(defaultValue)) : null != lastDefaultValue && element.removeAttribute("value");
		null == checked && null != defaultChecked && (element.defaultChecked = !!defaultChecked);
		null != checked && (element.checked = checked && "function" !== typeof checked && "symbol" !== typeof checked);
		null != name && "function" !== typeof name && "symbol" !== typeof name && "boolean" !== typeof name ? element.name = "" + getToStringValue(name) : element.removeAttribute("name");
	}
	function initInput(element, value, defaultValue, checked, defaultChecked, type, name, isHydrating) {
		null != type && "function" !== typeof type && "symbol" !== typeof type && "boolean" !== typeof type && (element.type = type);
		if (null != value || null != defaultValue) {
			if (!("submit" !== type && "reset" !== type || void 0 !== value && null !== value)) {
				track(element);
				return;
			}
			defaultValue = null != defaultValue ? "" + getToStringValue(defaultValue) : "";
			value = null != value ? "" + getToStringValue(value) : defaultValue;
			isHydrating || value === element.value || (element.value = value);
			element.defaultValue = value;
		}
		checked = null != checked ? checked : defaultChecked;
		checked = "function" !== typeof checked && "symbol" !== typeof checked && !!checked;
		element.checked = isHydrating ? element.checked : !!checked;
		element.defaultChecked = !!checked;
		null != name && "function" !== typeof name && "symbol" !== typeof name && "boolean" !== typeof name && (element.name = name);
		track(element);
	}
	function setDefaultValue(node, value) {
		node.defaultValue !== "" + value && (node.defaultValue = "" + value);
	}
	function updateOptions(node, multiple, propValue, setDefaultSelected) {
		node = node.options;
		if (multiple) {
			multiple = {};
			for (var i = 0; i < propValue.length; i++) multiple["$" + propValue[i]] = !0;
			for (propValue = 0; propValue < node.length; propValue++) i = multiple.hasOwnProperty("$" + node[propValue].value), node[propValue].selected !== i && (node[propValue].selected = i), i && setDefaultSelected && (node[propValue].defaultSelected = !0);
		} else {
			propValue = "" + getToStringValue(propValue);
			multiple = null;
			for (i = 0; i < node.length; i++) {
				if (node[i].value === propValue) {
					node[i].selected = !0;
					setDefaultSelected && (node[i].defaultSelected = !0);
					return;
				}
				null !== multiple || node[i].disabled || (multiple = node[i]);
			}
			null !== multiple && (multiple.selected = !0);
		}
	}
	function updateTextarea(element, value, defaultValue) {
		if (null != value && (value = "" + getToStringValue(value), value !== element.value && (element.value = value), null == defaultValue)) {
			element.defaultValue !== value && (element.defaultValue = value);
			return;
		}
		element.defaultValue = null != defaultValue ? "" + getToStringValue(defaultValue) : "";
	}
	function initTextarea(element, value, defaultValue, children) {
		if (null == value) {
			if (null != children) {
				if (null != defaultValue) throw Error(formatProdErrorMessage(92));
				if (isArrayImpl(children)) {
					if (1 < children.length) throw Error(formatProdErrorMessage(93));
					children = children[0];
				}
				defaultValue = children;
			}
			defaultValue ??= "";
			value = defaultValue;
		}
		defaultValue = getToStringValue(value);
		element.defaultValue = defaultValue;
		children = element.textContent;
		children === defaultValue && "" !== children && null !== children && (element.value = children);
		track(element);
	}
	function setTextContent(node, text) {
		if (text) {
			var firstChild = node.firstChild;
			if (firstChild && firstChild === node.lastChild && 3 === firstChild.nodeType) {
				firstChild.nodeValue = text;
				return;
			}
		}
		node.textContent = text;
	}
	var unitlessNumbers = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
	function setValueForStyle(style, styleName, value) {
		var isCustomProperty = 0 === styleName.indexOf("--");
		null == value || "boolean" === typeof value || "" === value ? isCustomProperty ? style.setProperty(styleName, "") : "float" === styleName ? style.cssFloat = "" : style[styleName] = "" : isCustomProperty ? style.setProperty(styleName, value) : "number" !== typeof value || 0 === value || unitlessNumbers.has(styleName) ? "float" === styleName ? style.cssFloat = value : style[styleName] = ("" + value).trim() : style[styleName] = value + "px";
	}
	function setValueForStyles(node, styles, prevStyles) {
		if (null != styles && "object" !== typeof styles) throw Error(formatProdErrorMessage(62));
		node = node.style;
		if (null != prevStyles) {
			for (var styleName in prevStyles) !prevStyles.hasOwnProperty(styleName) || null != styles && styles.hasOwnProperty(styleName) || (0 === styleName.indexOf("--") ? node.setProperty(styleName, "") : "float" === styleName ? node.cssFloat = "" : node[styleName] = "", viewTransitionMutationContext = !0);
			for (var styleName$16 in styles) styleName = styles[styleName$16], styles.hasOwnProperty(styleName$16) && prevStyles[styleName$16] !== styleName && (setValueForStyle(node, styleName$16, styleName), viewTransitionMutationContext = !0);
		} else for (var styleName$17 in styles) styles.hasOwnProperty(styleName$17) && setValueForStyle(node, styleName$17, styles[styleName$17]);
	}
	function isCustomElement(tagName) {
		if (-1 === tagName.indexOf("-")) return !1;
		switch (tagName) {
			case "annotation-xml":
			case "color-profile":
			case "font-face":
			case "font-face-src":
			case "font-face-uri":
			case "font-face-format":
			case "font-face-name":
			case "missing-glyph": return !1;
			default: return !0;
		}
	}
	var aliases = /* @__PURE__ */ new Map([
		["acceptCharset", "accept-charset"],
		["htmlFor", "for"],
		["httpEquiv", "http-equiv"],
		["crossOrigin", "crossorigin"],
		["accentHeight", "accent-height"],
		["alignmentBaseline", "alignment-baseline"],
		["arabicForm", "arabic-form"],
		["baselineShift", "baseline-shift"],
		["capHeight", "cap-height"],
		["clipPath", "clip-path"],
		["clipRule", "clip-rule"],
		["colorInterpolation", "color-interpolation"],
		["colorInterpolationFilters", "color-interpolation-filters"],
		["colorProfile", "color-profile"],
		["colorRendering", "color-rendering"],
		["dominantBaseline", "dominant-baseline"],
		["enableBackground", "enable-background"],
		["fillOpacity", "fill-opacity"],
		["fillRule", "fill-rule"],
		["floodColor", "flood-color"],
		["floodOpacity", "flood-opacity"],
		["fontFamily", "font-family"],
		["fontSize", "font-size"],
		["fontSizeAdjust", "font-size-adjust"],
		["fontStretch", "font-stretch"],
		["fontStyle", "font-style"],
		["fontVariant", "font-variant"],
		["fontWeight", "font-weight"],
		["glyphName", "glyph-name"],
		["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
		["glyphOrientationVertical", "glyph-orientation-vertical"],
		["horizAdvX", "horiz-adv-x"],
		["horizOriginX", "horiz-origin-x"],
		["imageRendering", "image-rendering"],
		["letterSpacing", "letter-spacing"],
		["lightingColor", "lighting-color"],
		["markerEnd", "marker-end"],
		["markerMid", "marker-mid"],
		["markerStart", "marker-start"],
		["maskType", "mask-type"],
		["overlinePosition", "overline-position"],
		["overlineThickness", "overline-thickness"],
		["paintOrder", "paint-order"],
		["panose-1", "panose-1"],
		["pointerEvents", "pointer-events"],
		["renderingIntent", "rendering-intent"],
		["shapeRendering", "shape-rendering"],
		["stopColor", "stop-color"],
		["stopOpacity", "stop-opacity"],
		["strikethroughPosition", "strikethrough-position"],
		["strikethroughThickness", "strikethrough-thickness"],
		["strokeDasharray", "stroke-dasharray"],
		["strokeDashoffset", "stroke-dashoffset"],
		["strokeLinecap", "stroke-linecap"],
		["strokeLinejoin", "stroke-linejoin"],
		["strokeMiterlimit", "stroke-miterlimit"],
		["strokeOpacity", "stroke-opacity"],
		["strokeWidth", "stroke-width"],
		["textAnchor", "text-anchor"],
		["textDecoration", "text-decoration"],
		["textRendering", "text-rendering"],
		["transformOrigin", "transform-origin"],
		["underlinePosition", "underline-position"],
		["underlineThickness", "underline-thickness"],
		["unicodeBidi", "unicode-bidi"],
		["unicodeRange", "unicode-range"],
		["unitsPerEm", "units-per-em"],
		["vAlphabetic", "v-alphabetic"],
		["vHanging", "v-hanging"],
		["vIdeographic", "v-ideographic"],
		["vMathematical", "v-mathematical"],
		["vectorEffect", "vector-effect"],
		["vertAdvY", "vert-adv-y"],
		["vertOriginX", "vert-origin-x"],
		["vertOriginY", "vert-origin-y"],
		["wordSpacing", "word-spacing"],
		["writingMode", "writing-mode"],
		["xmlnsXlink", "xmlns:xlink"],
		["xHeight", "x-height"]
	]);
	var isJavaScriptProtocol = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
	function sanitizeURL(url) {
		return isJavaScriptProtocol.test("" + url) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : url;
	}
	function noop$1() {}
	var currentReplayingEvent = null;
	function getEventTarget(nativeEvent) {
		nativeEvent = nativeEvent.target || nativeEvent.srcElement || window;
		nativeEvent.correspondingUseElement && (nativeEvent = nativeEvent.correspondingUseElement);
		return 3 === nativeEvent.nodeType ? nativeEvent.parentNode : nativeEvent;
	}
	var restoreTarget = null;
	var restoreQueue = null;
	function restoreStateOfTarget(target) {
		var internalInstance = getInstanceFromNode(target);
		if (internalInstance && (target = internalInstance.stateNode)) {
			var props = target[internalPropsKey] || null;
			a: switch (target = internalInstance.stateNode, internalInstance.type) {
				case "input":
					updateInput(target, props.value, props.defaultValue, props.defaultValue, props.checked, props.defaultChecked, props.type, props.name);
					internalInstance = props.name;
					if ("radio" === props.type && null != internalInstance) {
						for (props = target; props.parentNode;) props = props.parentNode;
						props = props.querySelectorAll("input[name=\"" + escapeSelectorAttributeValueInsideDoubleQuotes("" + internalInstance) + "\"][type=\"radio\"]");
						for (internalInstance = 0; internalInstance < props.length; internalInstance++) {
							var otherNode = props[internalInstance];
							if (otherNode !== target && otherNode.form === target.form) {
								var otherProps = otherNode[internalPropsKey] || null;
								if (!otherProps) throw Error(formatProdErrorMessage(90));
								updateInput(otherNode, otherProps.value, otherProps.defaultValue, otherProps.defaultValue, otherProps.checked, otherProps.defaultChecked, otherProps.type, otherProps.name);
							}
						}
						for (internalInstance = 0; internalInstance < props.length; internalInstance++) otherNode = props[internalInstance], otherNode.form === target.form && updateValueIfChanged(otherNode);
					}
					break a;
				case "textarea":
					updateTextarea(target, props.value, props.defaultValue);
					break a;
				case "select": internalInstance = props.value, null != internalInstance && updateOptions(target, !!props.multiple, internalInstance, !1);
			}
		}
	}
	var isInsideEventHandler = !1;
	function batchedUpdates$1(fn, a, b) {
		if (isInsideEventHandler) return fn(a, b);
		isInsideEventHandler = !0;
		try {
			return fn(a);
		} finally {
			if (isInsideEventHandler = !1, null !== restoreTarget || null !== restoreQueue) {
				if (flushSyncWork$1(), restoreTarget && (a = restoreTarget, fn = restoreQueue, restoreQueue = restoreTarget = null, restoreStateOfTarget(a), fn)) for (a = 0; a < fn.length; a++) restoreStateOfTarget(fn[a]);
			}
		}
	}
	function getListener(inst, registrationName) {
		var stateNode = inst.stateNode;
		if (null === stateNode) return null;
		var props = stateNode[internalPropsKey] || null;
		if (null === props) return null;
		stateNode = props[registrationName];
		a: switch (registrationName) {
			case "onClick":
			case "onClickCapture":
			case "onDoubleClick":
			case "onDoubleClickCapture":
			case "onMouseDown":
			case "onMouseDownCapture":
			case "onMouseMove":
			case "onMouseMoveCapture":
			case "onMouseUp":
			case "onMouseUpCapture":
			case "onMouseEnter":
				(props = !props.disabled) || (inst = inst.type, props = !("button" === inst || "input" === inst || "select" === inst || "textarea" === inst));
				inst = !props;
				break a;
			default: inst = !1;
		}
		if (inst) return null;
		if (stateNode && "function" !== typeof stateNode) throw Error(formatProdErrorMessage(231, registrationName, typeof stateNode));
		return stateNode;
	}
	var canUseDOM = !("undefined" === typeof window || "undefined" === typeof window.document || "undefined" === typeof window.document.createElement);
	var passiveBrowserEventsSupported = !1;
	if (canUseDOM) try {
		var options = {};
		Object.defineProperty(options, "passive", { get: function() {
			passiveBrowserEventsSupported = !0;
		} });
		window.addEventListener("test", options, options);
		window.removeEventListener("test", options, options);
	} catch (e) {
		passiveBrowserEventsSupported = !1;
	}
	var root = null;
	var startText = null;
	var fallbackText = null;
	function getData() {
		if (fallbackText) return fallbackText;
		var start, startValue = startText, startLength = startValue.length, end, endValue = "value" in root ? root.value : root.textContent, endLength = endValue.length;
		for (start = 0; start < startLength && startValue[start] === endValue[start]; start++);
		var minEnd = startLength - start;
		for (end = 1; end <= minEnd && startValue[startLength - end] === endValue[endLength - end]; end++);
		return fallbackText = endValue.slice(start, 1 < end ? 1 - end : void 0);
	}
	function getEventCharCode(nativeEvent) {
		var keyCode = nativeEvent.keyCode;
		"charCode" in nativeEvent ? (nativeEvent = nativeEvent.charCode, 0 === nativeEvent && 13 === keyCode && (nativeEvent = 13)) : nativeEvent = keyCode;
		10 === nativeEvent && (nativeEvent = 13);
		return 32 <= nativeEvent || 13 === nativeEvent ? nativeEvent : 0;
	}
	function functionThatReturnsTrue() {
		return !0;
	}
	function functionThatReturnsFalse() {
		return !1;
	}
	function createSyntheticEvent(Interface) {
		function SyntheticBaseEvent(reactName, reactEventType, targetInst, nativeEvent, nativeEventTarget) {
			this._reactName = reactName;
			this._targetInst = targetInst;
			this.type = reactEventType;
			this.nativeEvent = nativeEvent;
			this.target = nativeEventTarget;
			this.currentTarget = null;
			for (var propName in Interface) Interface.hasOwnProperty(propName) && (reactName = Interface[propName], this[propName] = reactName ? reactName(nativeEvent) : nativeEvent[propName]);
			this.isDefaultPrevented = (null != nativeEvent.defaultPrevented ? nativeEvent.defaultPrevented : !1 === nativeEvent.returnValue) ? functionThatReturnsTrue : functionThatReturnsFalse;
			this.isPropagationStopped = functionThatReturnsFalse;
			return this;
		}
		assign(SyntheticBaseEvent.prototype, {
			preventDefault: function() {
				this.defaultPrevented = !0;
				var event = this.nativeEvent;
				event && (event.preventDefault ? event.preventDefault() : "unknown" !== typeof event.returnValue && (event.returnValue = !1), this.isDefaultPrevented = functionThatReturnsTrue);
			},
			stopPropagation: function() {
				var event = this.nativeEvent;
				event && (event.stopPropagation ? event.stopPropagation() : "unknown" !== typeof event.cancelBubble && (event.cancelBubble = !0), this.isPropagationStopped = functionThatReturnsTrue);
			},
			persist: function() {},
			isPersistent: functionThatReturnsTrue
		});
		return SyntheticBaseEvent;
	}
	var EventInterface = {
		eventPhase: 0,
		bubbles: 0,
		cancelable: 0,
		timeStamp: function(event) {
			return event.timeStamp || Date.now();
		},
		defaultPrevented: 0,
		isTrusted: 0
	};
	var SyntheticEvent = createSyntheticEvent(EventInterface);
	var UIEventInterface = assign({}, EventInterface, {
		view: 0,
		detail: 0
	});
	var SyntheticUIEvent = createSyntheticEvent(UIEventInterface);
	var lastMovementX;
	var lastMovementY;
	var lastMouseEvent;
	var MouseEventInterface = assign({}, UIEventInterface, {
		screenX: 0,
		screenY: 0,
		clientX: 0,
		clientY: 0,
		pageX: 0,
		pageY: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		getModifierState: getEventModifierState,
		button: 0,
		buttons: 0,
		relatedTarget: function(event) {
			return void 0 === event.relatedTarget ? event.fromElement === event.srcElement ? event.toElement : event.fromElement : event.relatedTarget;
		},
		movementX: function(event) {
			if ("movementX" in event) return event.movementX;
			event !== lastMouseEvent && (lastMouseEvent && "mousemove" === event.type ? (lastMovementX = event.screenX - lastMouseEvent.screenX, lastMovementY = event.screenY - lastMouseEvent.screenY) : lastMovementY = lastMovementX = 0, lastMouseEvent = event);
			return lastMovementX;
		},
		movementY: function(event) {
			return "movementY" in event ? event.movementY : lastMovementY;
		}
	});
	var SyntheticMouseEvent = createSyntheticEvent(MouseEventInterface);
	var SyntheticDragEvent = createSyntheticEvent(assign({}, MouseEventInterface, { dataTransfer: 0 }));
	var SyntheticFocusEvent = createSyntheticEvent(assign({}, UIEventInterface, { relatedTarget: 0 }));
	var SyntheticAnimationEvent = createSyntheticEvent(assign({}, EventInterface, {
		animationName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	}));
	var SyntheticClipboardEvent = createSyntheticEvent(assign({}, EventInterface, { clipboardData: function(event) {
		return "clipboardData" in event ? event.clipboardData : window.clipboardData;
	} }));
	var SyntheticCompositionEvent = createSyntheticEvent(assign({}, EventInterface, { data: 0 }));
	var normalizeKey = {
		Esc: "Escape",
		Spacebar: " ",
		Left: "ArrowLeft",
		Up: "ArrowUp",
		Right: "ArrowRight",
		Down: "ArrowDown",
		Del: "Delete",
		Win: "OS",
		Menu: "ContextMenu",
		Apps: "ContextMenu",
		Scroll: "ScrollLock",
		MozPrintableKey: "Unidentified"
	};
	var translateToKey = {
		8: "Backspace",
		9: "Tab",
		12: "Clear",
		13: "Enter",
		16: "Shift",
		17: "Control",
		18: "Alt",
		19: "Pause",
		20: "CapsLock",
		27: "Escape",
		32: " ",
		33: "PageUp",
		34: "PageDown",
		35: "End",
		36: "Home",
		37: "ArrowLeft",
		38: "ArrowUp",
		39: "ArrowRight",
		40: "ArrowDown",
		45: "Insert",
		46: "Delete",
		112: "F1",
		113: "F2",
		114: "F3",
		115: "F4",
		116: "F5",
		117: "F6",
		118: "F7",
		119: "F8",
		120: "F9",
		121: "F10",
		122: "F11",
		123: "F12",
		144: "NumLock",
		145: "ScrollLock",
		224: "Meta"
	};
	var modifierKeyToProp = {
		Alt: "altKey",
		Control: "ctrlKey",
		Meta: "metaKey",
		Shift: "shiftKey"
	};
	function modifierStateGetter(keyArg) {
		var nativeEvent = this.nativeEvent;
		return nativeEvent.getModifierState ? nativeEvent.getModifierState(keyArg) : (keyArg = modifierKeyToProp[keyArg]) ? !!nativeEvent[keyArg] : !1;
	}
	function getEventModifierState() {
		return modifierStateGetter;
	}
	var SyntheticKeyboardEvent = createSyntheticEvent(assign({}, UIEventInterface, {
		key: function(nativeEvent) {
			if (nativeEvent.key) {
				var key = normalizeKey[nativeEvent.key] || nativeEvent.key;
				if ("Unidentified" !== key) return key;
			}
			return "keypress" === nativeEvent.type ? (nativeEvent = getEventCharCode(nativeEvent), 13 === nativeEvent ? "Enter" : String.fromCharCode(nativeEvent)) : "keydown" === nativeEvent.type || "keyup" === nativeEvent.type ? translateToKey[nativeEvent.keyCode] || "Unidentified" : "";
		},
		code: 0,
		location: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		repeat: 0,
		locale: 0,
		getModifierState: getEventModifierState,
		charCode: function(event) {
			return "keypress" === event.type ? getEventCharCode(event) : 0;
		},
		keyCode: function(event) {
			return "keydown" === event.type || "keyup" === event.type ? event.keyCode : 0;
		},
		which: function(event) {
			return "keypress" === event.type ? getEventCharCode(event) : "keydown" === event.type || "keyup" === event.type ? event.keyCode : 0;
		}
	}));
	var SyntheticPointerEvent = createSyntheticEvent(assign({}, MouseEventInterface, {
		pointerId: 0,
		width: 0,
		height: 0,
		pressure: 0,
		tangentialPressure: 0,
		tiltX: 0,
		tiltY: 0,
		twist: 0,
		pointerType: 0,
		isPrimary: 0
	}));
	var SyntheticSubmitEvent = createSyntheticEvent(assign({}, EventInterface, { submitter: 0 }));
	var SyntheticTouchEvent = createSyntheticEvent(assign({}, UIEventInterface, {
		touches: 0,
		targetTouches: 0,
		changedTouches: 0,
		altKey: 0,
		metaKey: 0,
		ctrlKey: 0,
		shiftKey: 0,
		getModifierState: getEventModifierState
	}));
	var SyntheticTransitionEvent = createSyntheticEvent(assign({}, EventInterface, {
		propertyName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	}));
	var SyntheticWheelEvent = createSyntheticEvent(assign({}, MouseEventInterface, {
		deltaX: function(event) {
			return "deltaX" in event ? event.deltaX : "wheelDeltaX" in event ? -event.wheelDeltaX : 0;
		},
		deltaY: function(event) {
			return "deltaY" in event ? event.deltaY : "wheelDeltaY" in event ? -event.wheelDeltaY : "wheelDelta" in event ? -event.wheelDelta : 0;
		},
		deltaZ: 0,
		deltaMode: 0
	}));
	var SyntheticToggleEvent = createSyntheticEvent(assign({}, EventInterface, {
		newState: 0,
		oldState: 0,
		source: 0
	}));
	var END_KEYCODES = [
		9,
		13,
		27,
		32
	];
	var canUseCompositionEvent = canUseDOM && "CompositionEvent" in window;
	var documentMode = null;
	canUseDOM && "documentMode" in document && (documentMode = document.documentMode);
	var canUseTextInputEvent = canUseDOM && "TextEvent" in window && !documentMode;
	var useFallbackCompositionData = canUseDOM && (!canUseCompositionEvent || documentMode && 8 < documentMode && 11 >= documentMode);
	var SPACEBAR_CHAR = String.fromCharCode(32);
	var hasSpaceKeypress = !1;
	function isFallbackCompositionEnd(domEventName, nativeEvent) {
		switch (domEventName) {
			case "keyup": return -1 !== END_KEYCODES.indexOf(nativeEvent.keyCode);
			case "keydown": return 229 !== nativeEvent.keyCode;
			case "keypress":
			case "mousedown":
			case "focusout": return !0;
			default: return !1;
		}
	}
	function getDataFromCustomEvent(nativeEvent) {
		nativeEvent = nativeEvent.detail;
		return "object" === typeof nativeEvent && "data" in nativeEvent ? nativeEvent.data : null;
	}
	var isComposing = !1;
	function getNativeBeforeInputChars(domEventName, nativeEvent) {
		switch (domEventName) {
			case "compositionend": return getDataFromCustomEvent(nativeEvent);
			case "keypress":
				if (32 !== nativeEvent.which) return null;
				hasSpaceKeypress = !0;
				return SPACEBAR_CHAR;
			case "textInput": return domEventName = nativeEvent.data, domEventName === SPACEBAR_CHAR && hasSpaceKeypress ? null : domEventName;
			default: return null;
		}
	}
	function getFallbackBeforeInputChars(domEventName, nativeEvent) {
		if (isComposing) return "compositionend" === domEventName || !canUseCompositionEvent && isFallbackCompositionEnd(domEventName, nativeEvent) ? (domEventName = getData(), fallbackText = startText = root = null, isComposing = !1, domEventName) : null;
		switch (domEventName) {
			case "paste": return null;
			case "keypress":
				if (!(nativeEvent.ctrlKey || nativeEvent.altKey || nativeEvent.metaKey) || nativeEvent.ctrlKey && nativeEvent.altKey) {
					if (nativeEvent.char && 1 < nativeEvent.char.length) return nativeEvent.char;
					if (nativeEvent.which) return String.fromCharCode(nativeEvent.which);
				}
				return null;
			case "compositionend": return useFallbackCompositionData && "ko" !== nativeEvent.locale ? null : nativeEvent.data;
			default: return null;
		}
	}
	var supportedInputTypes = {
		color: !0,
		date: !0,
		datetime: !0,
		"datetime-local": !0,
		email: !0,
		month: !0,
		number: !0,
		password: !0,
		range: !0,
		search: !0,
		tel: !0,
		text: !0,
		time: !0,
		url: !0,
		week: !0
	};
	function isTextInputElement(elem) {
		var nodeName = elem && elem.nodeName && elem.nodeName.toLowerCase();
		return "input" === nodeName ? !!supportedInputTypes[elem.type] : "textarea" === nodeName ? !0 : !1;
	}
	function createAndAccumulateChangeEvent(dispatchQueue, inst, nativeEvent, target) {
		restoreTarget ? restoreQueue ? restoreQueue.push(target) : restoreQueue = [target] : restoreTarget = target;
		inst = accumulateTwoPhaseListeners(inst, "onChange");
		0 < inst.length && (nativeEvent = new SyntheticEvent("onChange", "change", null, nativeEvent, target), dispatchQueue.push({
			event: nativeEvent,
			listeners: inst
		}));
	}
	var activeElement$1 = null;
	var activeElementInst$1 = null;
	function runEventInBatch(dispatchQueue) {
		processDispatchQueue(dispatchQueue, 0);
	}
	function getInstIfValueChanged(targetInst) {
		if (updateValueIfChanged(getNodeFromInstance(targetInst))) return targetInst;
	}
	function getTargetInstForChangeEvent(domEventName, targetInst) {
		if ("change" === domEventName) return targetInst;
	}
	var isInputEventSupported = !1;
	if (canUseDOM) {
		var JSCompiler_inline_result$jscomp$318;
		if (canUseDOM) {
			var isSupported$jscomp$inline_474 = "oninput" in document;
			if (!isSupported$jscomp$inline_474) {
				var element$jscomp$inline_475 = document.createElement("div");
				element$jscomp$inline_475.setAttribute("oninput", "return;");
				isSupported$jscomp$inline_474 = "function" === typeof element$jscomp$inline_475.oninput;
			}
			JSCompiler_inline_result$jscomp$318 = isSupported$jscomp$inline_474;
		} else JSCompiler_inline_result$jscomp$318 = !1;
		isInputEventSupported = JSCompiler_inline_result$jscomp$318 && (!document.documentMode || 9 < document.documentMode);
	}
	function stopWatchingForValueChange() {
		activeElement$1 && (activeElement$1.detachEvent("onpropertychange", handlePropertyChange), activeElementInst$1 = activeElement$1 = null);
	}
	function handlePropertyChange(nativeEvent) {
		if ("value" === nativeEvent.propertyName && getInstIfValueChanged(activeElementInst$1)) {
			var dispatchQueue = [];
			createAndAccumulateChangeEvent(dispatchQueue, activeElementInst$1, nativeEvent, getEventTarget(nativeEvent));
			batchedUpdates$1(runEventInBatch, dispatchQueue);
		}
	}
	function handleEventsForInputEventPolyfill(domEventName, target, targetInst) {
		"focusin" === domEventName ? (stopWatchingForValueChange(), activeElement$1 = target, activeElementInst$1 = targetInst, activeElement$1.attachEvent("onpropertychange", handlePropertyChange)) : "focusout" === domEventName && stopWatchingForValueChange();
	}
	function getTargetInstForInputEventPolyfill(domEventName) {
		if ("selectionchange" === domEventName || "keyup" === domEventName || "keydown" === domEventName) return getInstIfValueChanged(activeElementInst$1);
	}
	function getTargetInstForClickEvent(domEventName, targetInst) {
		if ("click" === domEventName) return getInstIfValueChanged(targetInst);
	}
	function getTargetInstForInputOrChangeEvent(domEventName, targetInst) {
		if ("input" === domEventName || "change" === domEventName) return getInstIfValueChanged(targetInst);
	}
	function is(x, y) {
		return x === y && (0 !== x || 1 / x === 1 / y) || x !== x && y !== y;
	}
	var objectIs = "function" === typeof Object.is ? Object.is : is;
	function shallowEqual(objA, objB) {
		if (objectIs(objA, objB)) return !0;
		if ("object" !== typeof objA || null === objA || "object" !== typeof objB || null === objB) return !1;
		var keysA = Object.keys(objA), keysB = Object.keys(objB);
		if (keysA.length !== keysB.length) return !1;
		for (keysB = 0; keysB < keysA.length; keysB++) {
			var currentKey = keysA[keysB];
			if (!hasOwnProperty.call(objB, currentKey) || !objectIs(objA[currentKey], objB[currentKey])) return !1;
		}
		return !0;
	}
	function getActiveElement(doc) {
		doc = doc || ("undefined" !== typeof document ? document : void 0);
		if ("undefined" === typeof doc) return null;
		try {
			return doc.activeElement || doc.body;
		} catch (e$20) {
			return doc.body;
		}
	}
	function getLeafNode(node) {
		for (; node && node.firstChild;) node = node.firstChild;
		return node;
	}
	function getNodeForCharacterOffset(root, offset) {
		var node = getLeafNode(root);
		root = 0;
		for (var nodeEnd; node;) {
			if (3 === node.nodeType) {
				nodeEnd = root + node.textContent.length;
				if (root <= offset && nodeEnd >= offset) return {
					node,
					offset: offset - root
				};
				root = nodeEnd;
			}
			a: {
				for (; node;) {
					if (node.nextSibling) {
						node = node.nextSibling;
						break a;
					}
					node = node.parentNode;
				}
				node = void 0;
			}
			node = getLeafNode(node);
		}
	}
	function containsNode(outerNode, innerNode) {
		return outerNode && innerNode ? outerNode === innerNode ? !0 : outerNode && 3 === outerNode.nodeType ? !1 : innerNode && 3 === innerNode.nodeType ? containsNode(outerNode, innerNode.parentNode) : "contains" in outerNode ? outerNode.contains(innerNode) : outerNode.compareDocumentPosition ? !!(outerNode.compareDocumentPosition(innerNode) & 16) : !1 : !1;
	}
	function getActiveElementDeep(containerInfo) {
		containerInfo = null != containerInfo && null != containerInfo.ownerDocument && null != containerInfo.ownerDocument.defaultView ? containerInfo.ownerDocument.defaultView : window;
		for (var element = getActiveElement(containerInfo.document); element instanceof containerInfo.HTMLIFrameElement;) {
			try {
				var JSCompiler_inline_result = "string" === typeof element.contentWindow.location.href;
			} catch (err) {
				JSCompiler_inline_result = !1;
			}
			if (JSCompiler_inline_result) containerInfo = element.contentWindow;
			else break;
			element = getActiveElement(containerInfo.document);
		}
		return element;
	}
	function hasSelectionCapabilities(elem) {
		var nodeName = elem && elem.nodeName && elem.nodeName.toLowerCase();
		return nodeName && ("input" === nodeName && ("text" === elem.type || "search" === elem.type || "tel" === elem.type || "url" === elem.type || "password" === elem.type) || "textarea" === nodeName || "true" === elem.contentEditable);
	}
	var skipSelectionChangeEvent = canUseDOM && "documentMode" in document && 11 >= document.documentMode;
	var activeElement = null;
	var activeElementInst = null;
	var lastSelection = null;
	var mouseDown = !1;
	function constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget) {
		var doc = nativeEventTarget.window === nativeEventTarget ? nativeEventTarget.document : 9 === nativeEventTarget.nodeType ? nativeEventTarget : nativeEventTarget.ownerDocument;
		mouseDown || null == activeElement || activeElement !== getActiveElement(doc) || (doc = activeElement, "selectionStart" in doc && hasSelectionCapabilities(doc) ? doc = {
			start: doc.selectionStart,
			end: doc.selectionEnd
		} : (doc = (doc.ownerDocument && doc.ownerDocument.defaultView || window).getSelection(), doc = {
			anchorNode: doc.anchorNode,
			anchorOffset: doc.anchorOffset,
			focusNode: doc.focusNode,
			focusOffset: doc.focusOffset
		}), lastSelection && shallowEqual(lastSelection, doc) || (lastSelection = doc, doc = accumulateTwoPhaseListeners(activeElementInst, "onSelect"), 0 < doc.length && (nativeEvent = new SyntheticEvent("onSelect", "select", null, nativeEvent, nativeEventTarget), dispatchQueue.push({
			event: nativeEvent,
			listeners: doc
		}), nativeEvent.target = activeElement)));
	}
	function makePrefixMap(styleProp, eventName) {
		var prefixes = {};
		prefixes[styleProp.toLowerCase()] = eventName.toLowerCase();
		prefixes["Webkit" + styleProp] = "webkit" + eventName;
		prefixes["Moz" + styleProp] = "moz" + eventName;
		return prefixes;
	}
	var vendorPrefixes = {
		animationend: makePrefixMap("Animation", "AnimationEnd"),
		animationiteration: makePrefixMap("Animation", "AnimationIteration"),
		animationstart: makePrefixMap("Animation", "AnimationStart"),
		transitionrun: makePrefixMap("Transition", "TransitionRun"),
		transitionstart: makePrefixMap("Transition", "TransitionStart"),
		transitioncancel: makePrefixMap("Transition", "TransitionCancel"),
		transitionend: makePrefixMap("Transition", "TransitionEnd")
	};
	var prefixedEventNames = {};
	var style = {};
	canUseDOM && (style = document.createElement("div").style, "AnimationEvent" in window || (delete vendorPrefixes.animationend.animation, delete vendorPrefixes.animationiteration.animation, delete vendorPrefixes.animationstart.animation), "TransitionEvent" in window || delete vendorPrefixes.transitionend.transition);
	function getVendorPrefixedEventName(eventName) {
		if (prefixedEventNames[eventName]) return prefixedEventNames[eventName];
		if (!vendorPrefixes[eventName]) return eventName;
		var prefixMap = vendorPrefixes[eventName], styleProp;
		for (styleProp in prefixMap) if (prefixMap.hasOwnProperty(styleProp) && styleProp in style) return prefixedEventNames[eventName] = prefixMap[styleProp];
		return eventName;
	}
	var ANIMATION_END = getVendorPrefixedEventName("animationend");
	var ANIMATION_ITERATION = getVendorPrefixedEventName("animationiteration");
	var ANIMATION_START = getVendorPrefixedEventName("animationstart");
	var TRANSITION_RUN = getVendorPrefixedEventName("transitionrun");
	var TRANSITION_START = getVendorPrefixedEventName("transitionstart");
	var TRANSITION_CANCEL = getVendorPrefixedEventName("transitioncancel");
	var TRANSITION_END = getVendorPrefixedEventName("transitionend");
	var topLevelEventsToReactNames = /* @__PURE__ */ new Map();
	var simpleEventPluginEvents = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
	simpleEventPluginEvents.push("scrollEnd");
	function registerSimpleEvent(domEventName, reactName) {
		topLevelEventsToReactNames.set(domEventName, reactName);
		registerTwoPhaseEvent(reactName, [domEventName]);
	}
	var globalClientIdCounter$1 = 0;
	function getViewTransitionName(props, instance) {
		if (null != props.name && "auto" !== props.name) return props.name;
		if (null !== instance.autoName) return instance.autoName;
		props = pendingEffectsRoot.identifierPrefix;
		var globalClientId = globalClientIdCounter$1++;
		props = "_" + props + "t_" + globalClientId.toString(32) + "_";
		return instance.autoName = props;
	}
	function getClassNameByType(classByType) {
		if (null == classByType || "string" === typeof classByType) return classByType;
		var className = null, activeTypes = pendingTransitionTypes;
		if (null !== activeTypes) for (var i = 0; i < activeTypes.length; i++) {
			var match = classByType[activeTypes[i]];
			if (null != match) {
				if ("none" === match) return "none";
				className = null == className ? match : className + (" " + match);
			}
		}
		return null == className ? classByType.default : className;
	}
	function getViewTransitionClassName(defaultClass, eventClass) {
		defaultClass = getClassNameByType(defaultClass);
		eventClass = getClassNameByType(eventClass);
		return null == eventClass ? "auto" === defaultClass ? null : defaultClass : "auto" === eventClass ? null : eventClass;
	}
	var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
		if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
			var event = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
				error
			});
			if (!window.dispatchEvent(event)) return;
		} else if ("object" === typeof process && "function" === typeof process.emit) {
			process.emit("uncaughtException", error);
			return;
		}
		console.error(error);
	};
	var concurrentQueues = [];
	var concurrentQueuesIndex = 0;
	var concurrentlyUpdatedLanes = 0;
	function finishQueueingConcurrentUpdates() {
		for (var endIndex = concurrentQueuesIndex, i = concurrentlyUpdatedLanes = concurrentQueuesIndex = 0; i < endIndex;) {
			var fiber = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var queue = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var update = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var lane = concurrentQueues[i];
			concurrentQueues[i++] = null;
			if (null !== queue && null !== update) {
				var pending = queue.pending;
				null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
				queue.pending = update;
			}
			0 !== lane && markUpdateLaneFromFiberToRoot(fiber, update, lane);
		}
	}
	function enqueueUpdate$1(fiber, queue, update, lane) {
		concurrentQueues[concurrentQueuesIndex++] = fiber;
		concurrentQueues[concurrentQueuesIndex++] = queue;
		concurrentQueues[concurrentQueuesIndex++] = update;
		concurrentQueues[concurrentQueuesIndex++] = lane;
		concurrentlyUpdatedLanes |= lane;
		fiber.lanes |= lane;
		fiber = fiber.alternate;
		null !== fiber && (fiber.lanes |= lane);
	}
	function enqueueConcurrentHookUpdate(fiber, queue, update, lane) {
		enqueueUpdate$1(fiber, queue, update, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function enqueueConcurrentRenderForLane(fiber, lane) {
		enqueueUpdate$1(fiber, null, null, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function markUpdateLaneFromFiberToRoot(sourceFiber, update, lane) {
		sourceFiber.lanes |= lane;
		var alternate = sourceFiber.alternate;
		null !== alternate && (alternate.lanes |= lane);
		for (var isHidden = !1, parent = sourceFiber.return; null !== parent;) parent.childLanes |= lane, alternate = parent.alternate, null !== alternate && (alternate.childLanes |= lane), 22 === parent.tag && (sourceFiber = parent.stateNode, null === sourceFiber || sourceFiber._visibility & 1 || (isHidden = !0)), sourceFiber = parent, parent = parent.return;
		return 3 === sourceFiber.tag ? (parent = sourceFiber.stateNode, isHidden && null !== update && (isHidden = 31 - clz32(lane), sourceFiber = parent.hiddenUpdates, alternate = sourceFiber[isHidden], null === alternate ? sourceFiber[isHidden] = [update] : alternate.push(update), update.lane = lane | 536870912), parent) : null;
	}
	function getRootForUpdatedFiber(sourceFiber) {
		if (50 < nestedUpdateCount) throw nestedUpdateCount = 0, rootWithNestedUpdates = null, Error(formatProdErrorMessage(185));
		for (var parent = sourceFiber.return; null !== parent;) sourceFiber = parent, parent = sourceFiber.return;
		return 3 === sourceFiber.tag ? sourceFiber.stateNode : null;
	}
	var emptyContextObject = {};
	function FiberNode(tag, pendingProps, key, mode) {
		this.tag = tag;
		this.key = key;
		this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null;
		this.index = 0;
		this.refCleanup = this.ref = null;
		this.pendingProps = pendingProps;
		this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null;
		this.mode = mode;
		this.subtreeFlags = this.flags = 0;
		this.deletions = null;
		this.childLanes = this.lanes = 0;
		this.alternate = null;
	}
	function createFiberImplClass(tag, pendingProps, key, mode) {
		return new FiberNode(tag, pendingProps, key, mode);
	}
	function shouldConstruct(Component) {
		Component = Component.prototype;
		return !(!Component || !Component.isReactComponent);
	}
	function createWorkInProgress(current, pendingProps) {
		var workInProgress = current.alternate;
		null === workInProgress ? (workInProgress = createFiberImplClass(current.tag, pendingProps, current.key, current.mode), workInProgress.elementType = current.elementType, workInProgress.type = current.type, workInProgress.stateNode = current.stateNode, workInProgress.alternate = current, current.alternate = workInProgress) : (workInProgress.pendingProps = pendingProps, workInProgress.type = current.type, workInProgress.flags = 0, workInProgress.subtreeFlags = 0, workInProgress.deletions = null);
		workInProgress.flags = current.flags & 0x47f00000;
		workInProgress.childLanes = current.childLanes;
		workInProgress.lanes = current.lanes;
		workInProgress.child = current.child;
		workInProgress.memoizedProps = current.memoizedProps;
		workInProgress.memoizedState = current.memoizedState;
		workInProgress.updateQueue = current.updateQueue;
		pendingProps = current.dependencies;
		workInProgress.dependencies = null === pendingProps ? null : {
			lanes: pendingProps.lanes,
			firstContext: pendingProps.firstContext
		};
		workInProgress.sibling = current.sibling;
		workInProgress.index = current.index;
		workInProgress.ref = current.ref;
		workInProgress.refCleanup = current.refCleanup;
		return workInProgress;
	}
	function resetWorkInProgress(workInProgress, renderLanes) {
		workInProgress.flags &= 0x47f00002;
		var current = workInProgress.alternate;
		null === current ? (workInProgress.childLanes = 0, workInProgress.lanes = renderLanes, workInProgress.child = null, workInProgress.subtreeFlags = 0, workInProgress.memoizedProps = null, workInProgress.memoizedState = null, workInProgress.updateQueue = null, workInProgress.dependencies = null, workInProgress.stateNode = null) : (workInProgress.childLanes = current.childLanes, workInProgress.lanes = current.lanes, workInProgress.child = current.child, workInProgress.subtreeFlags = 0, workInProgress.deletions = null, workInProgress.memoizedProps = current.memoizedProps, workInProgress.memoizedState = current.memoizedState, workInProgress.updateQueue = current.updateQueue, workInProgress.type = current.type, renderLanes = current.dependencies, workInProgress.dependencies = null === renderLanes ? null : {
			lanes: renderLanes.lanes,
			firstContext: renderLanes.firstContext
		});
		return workInProgress;
	}
	function createFiberFromTypeAndProps(type, key, pendingProps, owner, mode, lanes) {
		var fiberTag = 0;
		owner = type;
		if ("function" === typeof owner) shouldConstruct(owner) && (fiberTag = 1);
		else if ("string" === typeof owner) fiberTag = isHostHoistableType(type, pendingProps, contextStackCursor.current) ? 26 : "html" === type || "head" === type || "body" === type ? 27 : 5;
		else a: switch (owner) {
			case REACT_ACTIVITY_TYPE: return type = createFiberImplClass(31, pendingProps, key, mode), type.elementType = REACT_ACTIVITY_TYPE, type.lanes = lanes, type;
			case REACT_FRAGMENT_TYPE: return createFiberFromFragment(pendingProps.children, mode, lanes, key);
			case REACT_STRICT_MODE_TYPE:
				fiberTag = 8;
				mode |= 24;
				break;
			case REACT_PROFILER_TYPE: return type = createFiberImplClass(12, pendingProps, key, mode | 2), type.elementType = REACT_PROFILER_TYPE, type.lanes = lanes, type;
			case REACT_SUSPENSE_TYPE: return type = createFiberImplClass(13, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_TYPE, type.lanes = lanes, type;
			case REACT_SUSPENSE_LIST_TYPE: return type = createFiberImplClass(19, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_LIST_TYPE, type.lanes = lanes, type;
			case REACT_LEGACY_HIDDEN_TYPE:
			case REACT_VIEW_TRANSITION_TYPE: return type = mode | 32, type = createFiberImplClass(30, pendingProps, key, type), type.elementType = REACT_VIEW_TRANSITION_TYPE, type.lanes = lanes, type.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}, type;
			default:
				if ("object" === typeof owner && null !== owner) switch (owner.$$typeof) {
					case REACT_CONTEXT_TYPE:
						fiberTag = 10;
						break a;
					case REACT_CONSUMER_TYPE:
						fiberTag = 9;
						break a;
					case REACT_FORWARD_REF_TYPE:
						fiberTag = 11;
						break a;
					case REACT_MEMO_TYPE:
						fiberTag = 14;
						break a;
					case REACT_LAZY_TYPE:
						fiberTag = 16;
						owner = null;
						break a;
				}
				fiberTag = 29;
				pendingProps = Error(formatProdErrorMessage(130, null === type ? "null" : typeof type, ""));
				owner = null;
		}
		key = createFiberImplClass(fiberTag, pendingProps, key, mode);
		key.elementType = type;
		key.type = owner;
		key.lanes = lanes;
		return key;
	}
	function createFiberFromFragment(elements, mode, lanes, key) {
		elements = createFiberImplClass(7, elements, key, mode);
		elements.lanes = lanes;
		return elements;
	}
	function createFiberFromText(content, mode, lanes) {
		content = createFiberImplClass(6, content, null, mode);
		content.lanes = lanes;
		return content;
	}
	function createFiberFromDehydratedFragment(dehydratedNode) {
		var fiber = createFiberImplClass(18, null, null, 0);
		fiber.stateNode = dehydratedNode;
		return fiber;
	}
	function createFiberFromPortal(portal, mode, lanes) {
		mode = createFiberImplClass(4, null !== portal.children ? portal.children : [], portal.key, mode);
		mode.lanes = lanes;
		mode.stateNode = {
			containerInfo: portal.containerInfo,
			pendingChildren: null,
			implementation: portal.implementation
		};
		return mode;
	}
	var CapturedStacks = /* @__PURE__ */ new WeakMap();
	function createCapturedValueAtFiber(value, source) {
		if ("object" === typeof value && null !== value) {
			var existing = CapturedStacks.get(value);
			if (void 0 !== existing) return existing;
			source = {
				value,
				source,
				stack: getStackByFiberInDevAndProd(source)
			};
			CapturedStacks.set(value, source);
			return source;
		}
		return {
			value,
			source,
			stack: getStackByFiberInDevAndProd(source)
		};
	}
	var forkStack = [];
	var forkStackIndex = 0;
	var treeForkProvider = null;
	var treeForkCount = 0;
	var idStack = [];
	var idStackIndex = 0;
	var treeContextProvider = null;
	var treeContextId = 1;
	var treeContextOverflow = "";
	function pushTreeFork(workInProgress, totalChildren) {
		forkStack[forkStackIndex++] = treeForkCount;
		forkStack[forkStackIndex++] = treeForkProvider;
		treeForkProvider = workInProgress;
		treeForkCount = totalChildren;
	}
	function pushTreeId(workInProgress, totalChildren, index) {
		idStack[idStackIndex++] = treeContextId;
		idStack[idStackIndex++] = treeContextOverflow;
		idStack[idStackIndex++] = treeContextProvider;
		treeContextProvider = workInProgress;
		var baseIdWithLeadingBit = treeContextId;
		workInProgress = treeContextOverflow;
		var baseLength = 32 - clz32(baseIdWithLeadingBit) - 1;
		baseIdWithLeadingBit &= ~(1 << baseLength);
		index += 1;
		var length = 32 - clz32(totalChildren) + baseLength;
		if (30 < length) {
			var numberOfOverflowBits = baseLength - baseLength % 5;
			length = (baseIdWithLeadingBit & (1 << numberOfOverflowBits) - 1).toString(32);
			baseIdWithLeadingBit >>= numberOfOverflowBits;
			baseLength -= numberOfOverflowBits;
			treeContextId = 1 << 32 - clz32(totalChildren) + baseLength | index << baseLength | baseIdWithLeadingBit;
			treeContextOverflow = length + workInProgress;
		} else treeContextId = 1 << length | index << baseLength | baseIdWithLeadingBit, treeContextOverflow = workInProgress;
	}
	function pushMaterializedTreeId(workInProgress) {
		null !== workInProgress.return && (pushTreeFork(workInProgress, 1), pushTreeId(workInProgress, 1, 0));
	}
	function popTreeContext(workInProgress) {
		for (; workInProgress === treeForkProvider;) treeForkProvider = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null, treeForkCount = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null;
		for (; workInProgress === treeContextProvider;) treeContextProvider = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextOverflow = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextId = idStack[--idStackIndex], idStack[idStackIndex] = null;
	}
	function restoreSuspendedTreeContext(workInProgress, suspendedContext) {
		idStack[idStackIndex++] = treeContextId;
		idStack[idStackIndex++] = treeContextOverflow;
		idStack[idStackIndex++] = treeContextProvider;
		treeContextId = suspendedContext.id;
		treeContextOverflow = suspendedContext.overflow;
		treeContextProvider = workInProgress;
	}
	var hydrationParentFiber = null;
	var nextHydratableInstance = null;
	var isHydrating = !1;
	var hydrationErrors = null;
	var rootOrSingletonContext = !1;
	var HydrationMismatchException = Error(formatProdErrorMessage(519));
	function throwOnHydrationMismatch(fiber) {
		queueHydrationError(createCapturedValueAtFiber(Error(formatProdErrorMessage(418, 1 < arguments.length && void 0 !== arguments[1] && arguments[1] ? "text" : "HTML", "")), fiber));
		throw HydrationMismatchException;
	}
	function prepareToHydrateHostInstance(fiber) {
		var instance = fiber.stateNode, type = fiber.type, props = fiber.memoizedProps;
		instance[internalInstanceKey] = fiber;
		instance[internalPropsKey] = props;
		switch (type) {
			case "dialog":
				listenToNonDelegatedEvent("cancel", instance);
				listenToNonDelegatedEvent("close", instance);
				break;
			case "iframe":
			case "object":
			case "embed":
				listenToNonDelegatedEvent("load", instance);
				break;
			case "video":
			case "audio":
				for (type = 0; type < mediaEventTypes.length; type++) listenToNonDelegatedEvent(mediaEventTypes[type], instance);
				break;
			case "source":
				listenToNonDelegatedEvent("error", instance);
				break;
			case "img":
			case "image":
			case "link":
				listenToNonDelegatedEvent("error", instance);
				listenToNonDelegatedEvent("load", instance);
				break;
			case "details":
				listenToNonDelegatedEvent("toggle", instance);
				break;
			case "input":
				listenToNonDelegatedEvent("invalid", instance);
				initInput(instance, props.value, props.defaultValue, props.checked, props.defaultChecked, props.type, props.name, !0);
				break;
			case "select":
				listenToNonDelegatedEvent("invalid", instance);
				break;
			case "textarea": listenToNonDelegatedEvent("invalid", instance), initTextarea(instance, props.value, props.defaultValue, props.children);
		}
		type = props.children;
		"string" !== typeof type && "number" !== typeof type && "bigint" !== typeof type || instance.textContent === "" + type || !0 === props.suppressHydrationWarning || checkForUnmatchedText(instance.textContent, type) ? (null != props.popover && (listenToNonDelegatedEvent("beforetoggle", instance), listenToNonDelegatedEvent("toggle", instance)), null != props.onScroll && listenToNonDelegatedEvent("scroll", instance), null != props.onScrollEnd && listenToNonDelegatedEvent("scrollend", instance), null != props.onClick && (instance.onclick = noop$1), instance = !0) : instance = !1;
		instance || throwOnHydrationMismatch(fiber, !0);
	}
	function popToNextHostParent(fiber) {
		for (hydrationParentFiber = fiber.return; hydrationParentFiber;) switch (hydrationParentFiber.tag) {
			case 5:
			case 31:
			case 13:
				rootOrSingletonContext = !1;
				return;
			case 27:
			case 3:
				rootOrSingletonContext = !0;
				return;
			default: hydrationParentFiber = hydrationParentFiber.return;
		}
	}
	function popHydrationState(fiber) {
		if (fiber !== hydrationParentFiber) return !1;
		if (!isHydrating) return popToNextHostParent(fiber), isHydrating = !0, !1;
		var tag = fiber.tag, JSCompiler_temp;
		if (JSCompiler_temp = 3 !== tag && 27 !== tag) {
			if (JSCompiler_temp = 5 === tag) JSCompiler_temp = fiber.type, JSCompiler_temp = !("form" !== JSCompiler_temp && "button" !== JSCompiler_temp) || shouldSetTextContent(fiber.type, fiber.memoizedProps);
			JSCompiler_temp = !JSCompiler_temp;
		}
		JSCompiler_temp && nextHydratableInstance && throwOnHydrationMismatch(fiber);
		popToNextHostParent(fiber);
		if (13 === tag) {
			fiber = fiber.memoizedState;
			fiber = null !== fiber ? fiber.dehydrated : null;
			if (!fiber) throw Error(formatProdErrorMessage(317));
			nextHydratableInstance = getNextHydratableInstanceAfterHydrationBoundary(fiber);
		} else if (31 === tag) {
			fiber = fiber.memoizedState;
			fiber = null !== fiber ? fiber.dehydrated : null;
			if (!fiber) throw Error(formatProdErrorMessage(317));
			nextHydratableInstance = getNextHydratableInstanceAfterHydrationBoundary(fiber);
		} else 27 === tag ? (tag = nextHydratableInstance, isSingletonScope(fiber.type) ? (fiber = previousHydratableOnEnteringScopedSingleton, previousHydratableOnEnteringScopedSingleton = null, nextHydratableInstance = fiber) : nextHydratableInstance = tag) : nextHydratableInstance = hydrationParentFiber ? getNextHydratable(fiber.stateNode.nextSibling) : null;
		return !0;
	}
	function resetHydrationState() {
		nextHydratableInstance = hydrationParentFiber = null;
		isHydrating = !1;
	}
	function upgradeHydrationErrorsToRecoverable() {
		var queuedErrors = hydrationErrors;
		null !== queuedErrors && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = queuedErrors : workInProgressRootRecoverableErrors.push.apply(workInProgressRootRecoverableErrors, queuedErrors), hydrationErrors = null);
		return queuedErrors;
	}
	function queueHydrationError(error) {
		null === hydrationErrors ? hydrationErrors = [error] : hydrationErrors.push(error);
	}
	var valueCursor = createCursor(null);
	var currentlyRenderingFiber$1 = null;
	var lastContextDependency = null;
	function pushProvider(providerFiber, context, nextValue) {
		push(valueCursor, context._currentValue);
		context._currentValue = nextValue;
	}
	function popProvider(context) {
		context._currentValue = valueCursor.current;
		pop(valueCursor);
	}
	function scheduleContextWorkOnParentPath(parent, renderLanes, propagationRoot) {
		for (; null !== parent;) {
			var alternate = parent.alternate;
			(parent.childLanes & renderLanes) !== renderLanes ? (parent.childLanes |= renderLanes, null !== alternate && (alternate.childLanes |= renderLanes)) : null !== alternate && (alternate.childLanes & renderLanes) !== renderLanes && (alternate.childLanes |= renderLanes);
			if (parent === propagationRoot) break;
			parent = parent.return;
		}
	}
	function propagateContextChanges(workInProgress, contexts, renderLanes, forcePropagateEntireTree) {
		var fiber = workInProgress.child;
		null !== fiber && (fiber.return = workInProgress);
		for (; null !== fiber;) {
			var list = fiber.dependencies;
			if (null !== list) {
				var nextFiber = fiber.child;
				list = list.firstContext;
				a: for (; null !== list;) {
					var dependency = list;
					list = fiber;
					for (var i = 0; i < contexts.length; i++) if (dependency.context === contexts[i]) {
						list.lanes |= renderLanes;
						dependency = list.alternate;
						null !== dependency && (dependency.lanes |= renderLanes);
						scheduleContextWorkOnParentPath(list.return, renderLanes, workInProgress);
						forcePropagateEntireTree || (nextFiber = null);
						break a;
					}
					list = dependency.next;
				}
			} else if (18 === fiber.tag) {
				nextFiber = fiber.return;
				if (null === nextFiber) throw Error(formatProdErrorMessage(341));
				nextFiber.lanes |= renderLanes;
				list = nextFiber.alternate;
				null !== list && (list.lanes |= renderLanes);
				scheduleContextWorkOnParentPath(nextFiber, renderLanes, workInProgress);
				nextFiber = null;
			} else 13 === fiber.tag && null !== fiber.memoizedState && null === fiber.memoizedState.dehydrated ? (fiber.lanes |= renderLanes, nextFiber = fiber.alternate, null !== nextFiber && (nextFiber.lanes |= renderLanes), scheduleContextWorkOnParentPath(fiber.return, renderLanes, workInProgress), nextFiber = fiber.child, nextFiber = null !== nextFiber ? nextFiber.sibling : null) : nextFiber = fiber.child;
			if (null !== nextFiber) nextFiber.return = fiber;
			else for (nextFiber = fiber; null !== nextFiber;) {
				if (nextFiber === workInProgress) {
					nextFiber = null;
					break;
				}
				fiber = nextFiber.sibling;
				if (null !== fiber) {
					fiber.return = nextFiber.return;
					nextFiber = fiber;
					break;
				}
				nextFiber = nextFiber.return;
			}
			fiber = nextFiber;
		}
	}
	function propagateParentContextChanges(current, workInProgress, renderLanes, forcePropagateEntireTree) {
		current = null;
		for (var parent = workInProgress, isInsidePropagationBailout = !1; null !== parent;) {
			if (!isInsidePropagationBailout) {
				if (0 !== (parent.flags & 524288)) isInsidePropagationBailout = !0;
				else if (0 !== (parent.flags & 262144)) break;
			}
			if (10 === parent.tag) {
				var currentParent = parent.alternate;
				if (null === currentParent) throw Error(formatProdErrorMessage(387));
				currentParent = currentParent.memoizedProps;
				if (null !== currentParent) {
					var context = parent.type;
					objectIs(parent.pendingProps.value, currentParent.value) || (null !== current ? current.push(context) : current = [context]);
				}
			} else if (parent === hostTransitionProviderCursor.current) {
				currentParent = parent.alternate;
				if (null === currentParent) throw Error(formatProdErrorMessage(387));
				currentParent.memoizedState.memoizedState !== parent.memoizedState.memoizedState && (null !== current ? current.push(HostTransitionContext) : current = [HostTransitionContext]);
			}
			parent = parent.return;
		}
		null !== current && propagateContextChanges(workInProgress, current, renderLanes, forcePropagateEntireTree);
		workInProgress.flags |= 262144;
		return null !== current;
	}
	function checkIfContextChanged(currentDependencies) {
		for (currentDependencies = currentDependencies.firstContext; null !== currentDependencies;) {
			if (!objectIs(currentDependencies.context._currentValue, currentDependencies.memoizedValue)) return !0;
			currentDependencies = currentDependencies.next;
		}
		return !1;
	}
	function prepareToReadContext(workInProgress) {
		currentlyRenderingFiber$1 = workInProgress;
		lastContextDependency = null;
		workInProgress = workInProgress.dependencies;
		null !== workInProgress && (workInProgress.firstContext = null);
	}
	function readContext(context) {
		return readContextForConsumer(currentlyRenderingFiber$1, context);
	}
	function readContextDuringReconciliation(consumer, context) {
		null === currentlyRenderingFiber$1 && prepareToReadContext(consumer);
		return readContextForConsumer(consumer, context);
	}
	function readContextForConsumer(consumer, context) {
		var value = context._currentValue;
		context = {
			context,
			memoizedValue: value,
			next: null
		};
		if (null === lastContextDependency) {
			if (null === consumer) throw Error(formatProdErrorMessage(308));
			lastContextDependency = context;
			consumer.dependencies = {
				lanes: 0,
				firstContext: context
			};
			consumer.flags |= 524288;
		} else lastContextDependency = lastContextDependency.next = context;
		return value;
	}
	var AbortControllerLocal = "undefined" !== typeof AbortController ? AbortController : function() {
		var listeners = [], signal = this.signal = {
			aborted: !1,
			addEventListener: function(type, listener) {
				listeners.push(listener);
			}
		};
		this.abort = function() {
			signal.aborted = !0;
			listeners.forEach(function(listener) {
				return listener();
			});
		};
	};
	var scheduleCallback$2 = Scheduler.unstable_scheduleCallback;
	var NormalPriority = Scheduler.unstable_NormalPriority;
	var CacheContext = {
		$$typeof: REACT_CONTEXT_TYPE,
		Consumer: null,
		Provider: null,
		_currentValue: null,
		_currentValue2: null,
		_threadCount: 0
	};
	function createCache() {
		return {
			controller: new AbortControllerLocal(),
			data: /* @__PURE__ */ new Map(),
			refCount: 0
		};
	}
	function releaseCache(cache) {
		cache.refCount--;
		0 === cache.refCount && scheduleCallback$2(NormalPriority, function() {
			cache.controller.abort();
		});
	}
	function queueTransitionTypes(root, transitionTypes) {
		if (0 !== (root.pendingLanes & 4194048)) {
			var queued = root.transitionTypes;
			null === queued && (queued = root.transitionTypes = []);
			for (root = 0; root < transitionTypes.length; root++) {
				var transitionType = transitionTypes[root];
				-1 === queued.indexOf(transitionType) && queued.push(transitionType);
			}
		}
	}
	var entangledTransitionTypes = null;
	function claimQueuedTransitionTypes(root) {
		var claimed = root.transitionTypes;
		root.transitionTypes = null;
		return claimed;
	}
	var currentEntangledListeners = null;
	var currentEntangledPendingCount = 0;
	var currentEntangledLane = 0;
	var currentEntangledActionThenable = null;
	function entangleAsyncAction(transition, thenable) {
		if (null === currentEntangledListeners) {
			var entangledListeners = currentEntangledListeners = [];
			currentEntangledPendingCount = 0;
			currentEntangledLane = requestTransitionLane();
			currentEntangledActionThenable = {
				status: "pending",
				value: void 0,
				then: function(resolve) {
					entangledListeners.push(resolve);
				}
			};
		}
		currentEntangledPendingCount++;
		thenable.then(pingEngtangledActionScope, pingEngtangledActionScope);
		return thenable;
	}
	function pingEngtangledActionScope() {
		if (0 === --currentEntangledPendingCount && (entangledTransitionTypes = null, null !== currentEntangledListeners)) {
			null !== currentEntangledActionThenable && (currentEntangledActionThenable.status = "fulfilled");
			var listeners = currentEntangledListeners;
			currentEntangledListeners = null;
			currentEntangledLane = 0;
			currentEntangledActionThenable = null;
			for (var i = 0; i < listeners.length; i++) (0, listeners[i])();
		}
	}
	function chainThenableValue(thenable, result) {
		var listeners = [], thenableWithOverride = {
			status: "pending",
			value: null,
			reason: null,
			then: function(resolve) {
				listeners.push(resolve);
			}
		};
		thenable.then(function() {
			thenableWithOverride.status = "fulfilled";
			thenableWithOverride.value = result;
			for (var i = 0; i < listeners.length; i++) (0, listeners[i])(result);
		}, function(error) {
			thenableWithOverride.status = "rejected";
			thenableWithOverride.reason = error;
			for (error = 0; error < listeners.length; error++) (0, listeners[error])(void 0);
		});
		return thenableWithOverride;
	}
	var prevOnStartTransitionFinish = ReactSharedInternals.S;
	ReactSharedInternals.S = function(transition, returnValue) {
		globalMostRecentTransitionTime = now();
		"object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && entangleAsyncAction(transition, returnValue);
		if (null !== entangledTransitionTypes) for (var root$28 = firstScheduledRoot; null !== root$28;) queueTransitionTypes(root$28, entangledTransitionTypes), root$28 = root$28.next;
		root$28 = transition.types;
		if (null !== root$28) {
			for (var root$29 = firstScheduledRoot; null !== root$29;) queueTransitionTypes(root$29, root$28), root$29 = root$29.next;
			if (0 !== currentEntangledLane) {
				root$29 = entangledTransitionTypes;
				null === root$29 && (root$29 = entangledTransitionTypes = []);
				for (var i = 0; i < root$28.length; i++) {
					var transitionType = root$28[i];
					-1 === root$29.indexOf(transitionType) && root$29.push(transitionType);
				}
			}
		}
		null !== prevOnStartTransitionFinish && prevOnStartTransitionFinish(transition, returnValue);
	};
	var resumedCache = createCursor(null);
	function peekCacheFromPool() {
		var cacheResumedFromPreviousRender = resumedCache.current;
		return null !== cacheResumedFromPreviousRender ? cacheResumedFromPreviousRender : workInProgressRoot.pooledCache;
	}
	function pushTransition(offscreenWorkInProgress, prevCachePool) {
		null === prevCachePool ? push(resumedCache, resumedCache.current) : push(resumedCache, prevCachePool.pool);
	}
	function getSuspendedCache() {
		var cacheFromPool = peekCacheFromPool();
		return null === cacheFromPool ? null : {
			parent: CacheContext._currentValue,
			pool: cacheFromPool
		};
	}
	var SuspenseException = Error(formatProdErrorMessage(460));
	var SuspenseyCommitException = Error(formatProdErrorMessage(474));
	var SuspenseActionException = Error(formatProdErrorMessage(542));
	var noopSuspenseyCommitThenable = { then: function() {} };
	function isThenableResolved(thenable) {
		thenable = thenable.status;
		return "fulfilled" === thenable || "rejected" === thenable;
	}
	function trackUsedThenable(thenableState, thenable, index) {
		index = thenableState[index];
		void 0 === index ? thenableState.push(thenable) : index !== thenable && (thenable.then(noop$1, noop$1), thenable = index);
		switch (thenable.status) {
			case "fulfilled": return thenable.value;
			case "rejected":
				thenableState = thenable.reason;
				checkIfUseWrappedInAsyncCatch(thenableState);
				if (void 0 === thenableState && !("reason" in thenable)) throw Error(formatProdErrorMessage(600));
				throw thenableState;
			default:
				if ("string" === typeof thenable.status) thenable.then(noop$1, noop$1);
				else {
					thenableState = workInProgressRoot;
					if (null !== thenableState && 100 < thenableState.shellSuspendCounter) throw Error(formatProdErrorMessage(482));
					thenableState = thenable;
					thenableState.status = "pending";
					thenableState.then(function(fulfilledValue) {
						if ("pending" === thenable.status) {
							var fulfilledThenable = thenable;
							fulfilledThenable.status = "fulfilled";
							fulfilledThenable.value = fulfilledValue;
						}
					}, function(error) {
						if ("pending" === thenable.status) {
							var rejectedThenable = thenable;
							rejectedThenable.status = "rejected";
							rejectedThenable.reason = error;
						}
					});
				}
				switch (thenable.status) {
					case "fulfilled": return thenable.value;
					case "rejected": throw thenableState = thenable.reason, checkIfUseWrappedInAsyncCatch(thenableState), thenableState;
				}
				suspendedThenable = thenable;
				throw SuspenseException;
		}
	}
	function resolveLazy(lazyType) {
		try {
			return (0, lazyType._init)(lazyType._payload);
		} catch (x) {
			if (null !== x && "object" === typeof x && "function" === typeof x.then) throw suspendedThenable = x, SuspenseException;
			throw x;
		}
	}
	var suspendedThenable = null;
	function getSuspendedThenable() {
		if (null === suspendedThenable) throw Error(formatProdErrorMessage(459));
		var thenable = suspendedThenable;
		suspendedThenable = null;
		return thenable;
	}
	function checkIfUseWrappedInAsyncCatch(rejectedReason) {
		if (rejectedReason === SuspenseException || rejectedReason === SuspenseActionException) throw Error(formatProdErrorMessage(483));
	}
	var thenableState$1 = null;
	var thenableIndexCounter$1 = 0;
	function unwrapThenable(thenable) {
		var index = thenableIndexCounter$1;
		thenableIndexCounter$1 += 1;
		null === thenableState$1 && (thenableState$1 = []);
		return trackUsedThenable(thenableState$1, thenable, index);
	}
	function coerceRef(workInProgress, element) {
		element = element.props.ref;
		workInProgress.ref = void 0 !== element ? element : null;
	}
	function throwOnInvalidObjectTypeImpl(returnFiber, newChild) {
		if (newChild.$$typeof === REACT_LEGACY_ELEMENT_TYPE) throw Error(formatProdErrorMessage(525));
		returnFiber = Object.prototype.toString.call(newChild);
		throw Error(formatProdErrorMessage(31, "[object Object]" === returnFiber ? "object with keys {" + Object.keys(newChild).join(", ") + "}" : returnFiber));
	}
	function createChildReconciler(shouldTrackSideEffects) {
		function deleteChild(returnFiber, childToDelete) {
			if (shouldTrackSideEffects) {
				var deletions = returnFiber.deletions;
				null === deletions ? (returnFiber.deletions = [childToDelete], returnFiber.flags |= 16) : deletions.push(childToDelete);
			}
		}
		function deleteRemainingChildren(returnFiber, currentFirstChild) {
			if (!shouldTrackSideEffects) return null;
			for (; null !== currentFirstChild;) deleteChild(returnFiber, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
			return null;
		}
		function mapRemainingChildren(currentFirstChild) {
			for (var existingChildren = /* @__PURE__ */ new Map(); null !== currentFirstChild;) null === currentFirstChild.key ? existingChildren.set(currentFirstChild.index, currentFirstChild) : existingChildren.set(currentFirstChild.key, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
			return existingChildren;
		}
		function useFiber(fiber, pendingProps) {
			fiber = createWorkInProgress(fiber, pendingProps);
			fiber.index = 0;
			fiber.sibling = null;
			return fiber;
		}
		function placeChild(newFiber, lastPlacedIndex, newIndex) {
			newFiber.index = newIndex;
			if (!shouldTrackSideEffects) return newFiber.flags |= 1048576, lastPlacedIndex;
			newIndex = newFiber.alternate;
			if (null !== newIndex) return newIndex = newIndex.index, newIndex < lastPlacedIndex ? (newFiber.flags |= 2, lastPlacedIndex) : newIndex;
			newFiber.flags |= 0x8000002;
			return lastPlacedIndex;
		}
		function placeSingleChild(newFiber) {
			shouldTrackSideEffects && null === newFiber.alternate && (newFiber.flags |= 0x8000002);
			return newFiber;
		}
		function updateTextNode(returnFiber, current, textContent, lanes) {
			if (null === current || 6 !== current.tag) return current = createFiberFromText(textContent, returnFiber.mode, lanes), current.return = returnFiber, current;
			current = useFiber(current, textContent);
			current.return = returnFiber;
			return current;
		}
		function updateElement(returnFiber, current, element, lanes) {
			var elementType = element.type;
			if (elementType === REACT_FRAGMENT_TYPE) return returnFiber = updateFragment(returnFiber, current, element.props.children, lanes, element.key), coerceRef(returnFiber, element), returnFiber;
			if (null !== current && (current.elementType === elementType || "object" === typeof elementType && null !== elementType && elementType.$$typeof === REACT_LAZY_TYPE && resolveLazy(elementType) === current.type)) return current = useFiber(current, element.props), coerceRef(current, element), current.return = returnFiber, current;
			current = createFiberFromTypeAndProps(element.type, element.key, element.props, null, returnFiber.mode, lanes);
			coerceRef(current, element);
			current.return = returnFiber;
			return current;
		}
		function updatePortal(returnFiber, current, portal, lanes) {
			if (null === current || 4 !== current.tag || current.stateNode.containerInfo !== portal.containerInfo || current.stateNode.implementation !== portal.implementation) return current = createFiberFromPortal(portal, returnFiber.mode, lanes), current.return = returnFiber, current;
			current = useFiber(current, portal.children || []);
			current.return = returnFiber;
			return current;
		}
		function updateFragment(returnFiber, current, fragment, lanes, key) {
			if (null === current || 7 !== current.tag) return current = createFiberFromFragment(fragment, returnFiber.mode, lanes, key), current.return = returnFiber, current;
			current = useFiber(current, fragment);
			current.return = returnFiber;
			return current;
		}
		function createChild(returnFiber, newChild, lanes) {
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return newChild = createFiberFromText("" + newChild, returnFiber.mode, lanes), newChild.return = returnFiber, newChild;
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return lanes = createFiberFromTypeAndProps(newChild.type, newChild.key, newChild.props, null, returnFiber.mode, lanes), coerceRef(lanes, newChild), lanes.return = returnFiber, lanes;
					case REACT_PORTAL_TYPE: return newChild = createFiberFromPortal(newChild, returnFiber.mode, lanes), newChild.return = returnFiber, newChild;
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), createChild(returnFiber, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return newChild = createFiberFromFragment(newChild, returnFiber.mode, lanes, null), newChild.return = returnFiber, newChild;
				if ("function" === typeof newChild.then) return createChild(returnFiber, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return createChild(returnFiber, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function updateSlot(returnFiber, oldFiber, newChild, lanes) {
			var key = null !== oldFiber ? oldFiber.key : null;
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return null !== key ? null : updateTextNode(returnFiber, oldFiber, "" + newChild, lanes);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return newChild.key === key ? updateElement(returnFiber, oldFiber, newChild, lanes) : null;
					case REACT_PORTAL_TYPE: return newChild.key === key ? updatePortal(returnFiber, oldFiber, newChild, lanes) : null;
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), updateSlot(returnFiber, oldFiber, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return null !== key ? null : updateFragment(returnFiber, oldFiber, newChild, lanes, null);
				if ("function" === typeof newChild.then) return updateSlot(returnFiber, oldFiber, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return updateSlot(returnFiber, oldFiber, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function updateFromMap(existingChildren, returnFiber, newIdx, newChild, lanes) {
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return existingChildren = existingChildren.get(newIdx) || null, updateTextNode(returnFiber, existingChildren, "" + newChild, lanes);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return existingChildren = existingChildren.get(null === newChild.key ? newIdx : newChild.key) || null, updateElement(returnFiber, existingChildren, newChild, lanes);
					case REACT_PORTAL_TYPE: return existingChildren = existingChildren.get(null === newChild.key ? newIdx : newChild.key) || null, updatePortal(returnFiber, existingChildren, newChild, lanes);
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), updateFromMap(existingChildren, returnFiber, newIdx, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return existingChildren = existingChildren.get(newIdx) || null, updateFragment(returnFiber, existingChildren, newChild, lanes, null);
				if ("function" === typeof newChild.then) return updateFromMap(existingChildren, returnFiber, newIdx, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return updateFromMap(existingChildren, returnFiber, newIdx, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function reconcileChildrenArray(returnFiber, currentFirstChild, newChildren, lanes) {
			for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null; null !== oldFiber && newIdx < newChildren.length; newIdx++) {
				oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
				var newFiber = updateSlot(returnFiber, oldFiber, newChildren[newIdx], lanes);
				if (null === newFiber) {
					null === oldFiber && (oldFiber = nextOldFiber);
					break;
				}
				shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
				currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
				null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
				previousNewFiber = newFiber;
				oldFiber = nextOldFiber;
			}
			if (newIdx === newChildren.length) return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
			if (null === oldFiber) {
				for (; newIdx < newChildren.length; newIdx++) oldFiber = createChild(returnFiber, newChildren[newIdx], lanes), null !== oldFiber && (currentFirstChild = placeChild(oldFiber, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = oldFiber : previousNewFiber.sibling = oldFiber, previousNewFiber = oldFiber);
				isHydrating && pushTreeFork(returnFiber, newIdx);
				return resultingFirstChild;
			}
			for (oldFiber = mapRemainingChildren(oldFiber); newIdx < newChildren.length; newIdx++) nextOldFiber = updateFromMap(oldFiber, returnFiber, newIdx, newChildren[newIdx], lanes), null !== nextOldFiber && (shouldTrackSideEffects && (newFiber = nextOldFiber.alternate, null !== newFiber && oldFiber.delete(null === newFiber.key ? newIdx : newFiber.key)), currentFirstChild = placeChild(nextOldFiber, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = nextOldFiber : previousNewFiber.sibling = nextOldFiber, previousNewFiber = nextOldFiber);
			shouldTrackSideEffects && oldFiber.forEach(function(child) {
				return deleteChild(returnFiber, child);
			});
			isHydrating && pushTreeFork(returnFiber, newIdx);
			return resultingFirstChild;
		}
		function reconcileChildrenIterator(returnFiber, currentFirstChild, newChildren, lanes) {
			if (null == newChildren) throw Error(formatProdErrorMessage(151));
			for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null, step = newChildren.next(); null !== oldFiber && !step.done; newIdx++, step = newChildren.next()) {
				oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
				var newFiber = updateSlot(returnFiber, oldFiber, step.value, lanes);
				if (null === newFiber) {
					null === oldFiber && (oldFiber = nextOldFiber);
					break;
				}
				shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
				currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
				null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
				previousNewFiber = newFiber;
				oldFiber = nextOldFiber;
			}
			if (step.done) return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
			if (null === oldFiber) {
				for (; !step.done; newIdx++, step = newChildren.next()) step = createChild(returnFiber, step.value, lanes), null !== step && (currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
				isHydrating && pushTreeFork(returnFiber, newIdx);
				return resultingFirstChild;
			}
			for (oldFiber = mapRemainingChildren(oldFiber); !step.done; newIdx++, step = newChildren.next()) step = updateFromMap(oldFiber, returnFiber, newIdx, step.value, lanes), null !== step && (shouldTrackSideEffects && (nextOldFiber = step.alternate, null !== nextOldFiber && oldFiber.delete(null === nextOldFiber.key ? newIdx : nextOldFiber.key)), currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
			shouldTrackSideEffects && oldFiber.forEach(function(child) {
				return deleteChild(returnFiber, child);
			});
			isHydrating && pushTreeFork(returnFiber, newIdx);
			return resultingFirstChild;
		}
		function reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes) {
			"object" === typeof newChild && null !== newChild && newChild.type === REACT_FRAGMENT_TYPE && null === newChild.key && void 0 === newChild.props.ref && (newChild = newChild.props.children);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE:
						a: {
							for (var key = newChild.key; null !== currentFirstChild;) {
								if (currentFirstChild.key === key) {
									key = newChild.type;
									if (key === REACT_FRAGMENT_TYPE) {
										if (7 === currentFirstChild.tag) {
											deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
											lanes = useFiber(currentFirstChild, newChild.props.children);
											coerceRef(lanes, newChild);
											lanes.return = returnFiber;
											returnFiber = lanes;
											break a;
										}
									} else if (currentFirstChild.elementType === key || "object" === typeof key && null !== key && key.$$typeof === REACT_LAZY_TYPE && resolveLazy(key) === currentFirstChild.type) {
										deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
										lanes = useFiber(currentFirstChild, newChild.props);
										coerceRef(lanes, newChild);
										lanes.return = returnFiber;
										returnFiber = lanes;
										break a;
									}
									deleteRemainingChildren(returnFiber, currentFirstChild);
									break;
								} else deleteChild(returnFiber, currentFirstChild);
								currentFirstChild = currentFirstChild.sibling;
							}
							newChild.type === REACT_FRAGMENT_TYPE ? (lanes = createFiberFromFragment(newChild.props.children, returnFiber.mode, lanes, newChild.key), coerceRef(lanes, newChild), lanes.return = returnFiber, returnFiber = lanes) : (lanes = createFiberFromTypeAndProps(newChild.type, newChild.key, newChild.props, null, returnFiber.mode, lanes), coerceRef(lanes, newChild), lanes.return = returnFiber, returnFiber = lanes);
						}
						return placeSingleChild(returnFiber);
					case REACT_PORTAL_TYPE:
						a: {
							for (key = newChild.key; null !== currentFirstChild;) {
								if (currentFirstChild.key === key) if (4 === currentFirstChild.tag && currentFirstChild.stateNode.containerInfo === newChild.containerInfo && currentFirstChild.stateNode.implementation === newChild.implementation) {
									deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
									lanes = useFiber(currentFirstChild, newChild.children || []);
									lanes.return = returnFiber;
									returnFiber = lanes;
									break a;
								} else {
									deleteRemainingChildren(returnFiber, currentFirstChild);
									break;
								}
								else deleteChild(returnFiber, currentFirstChild);
								currentFirstChild = currentFirstChild.sibling;
							}
							lanes = createFiberFromPortal(newChild, returnFiber.mode, lanes);
							lanes.return = returnFiber;
							returnFiber = lanes;
						}
						return placeSingleChild(returnFiber);
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes);
				}
				if (isArrayImpl(newChild)) return reconcileChildrenArray(returnFiber, currentFirstChild, newChild, lanes);
				if (getIteratorFn(newChild)) {
					key = getIteratorFn(newChild);
					if ("function" !== typeof key) throw Error(formatProdErrorMessage(150));
					newChild = key.call(newChild);
					return reconcileChildrenIterator(returnFiber, currentFirstChild, newChild, lanes);
				}
				if ("function" === typeof newChild.then) return reconcileChildFibersImpl(returnFiber, currentFirstChild, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return reconcileChildFibersImpl(returnFiber, currentFirstChild, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return "string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild ? (newChild = "" + newChild, null !== currentFirstChild && 6 === currentFirstChild.tag ? (deleteRemainingChildren(returnFiber, currentFirstChild.sibling), lanes = useFiber(currentFirstChild, newChild), lanes.return = returnFiber, returnFiber = lanes) : (deleteRemainingChildren(returnFiber, currentFirstChild), lanes = createFiberFromText(newChild, returnFiber.mode, lanes), lanes.return = returnFiber, returnFiber = lanes), placeSingleChild(returnFiber)) : deleteRemainingChildren(returnFiber, currentFirstChild);
		}
		return function(returnFiber, currentFirstChild, newChild, lanes) {
			try {
				thenableIndexCounter$1 = 0;
				var firstChildFiber = reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes);
				thenableState$1 = null;
				return firstChildFiber;
			} catch (x) {
				if (x === SuspenseException || x === SuspenseActionException) throw x;
				var fiber = createFiberImplClass(29, x, null, returnFiber.mode);
				fiber.lanes = lanes;
				fiber.return = returnFiber;
				return fiber;
			}
		};
	}
	var reconcileChildFibers = createChildReconciler(!0);
	var mountChildFibers = createChildReconciler(!1);
	var hasForceUpdate = !1;
	function initializeUpdateQueue(fiber) {
		fiber.updateQueue = {
			baseState: fiber.memoizedState,
			firstBaseUpdate: null,
			lastBaseUpdate: null,
			shared: {
				pending: null,
				lanes: 0,
				hiddenCallbacks: null
			},
			callbacks: null
		};
	}
	function cloneUpdateQueue(current, workInProgress) {
		current = current.updateQueue;
		workInProgress.updateQueue === current && (workInProgress.updateQueue = {
			baseState: current.baseState,
			firstBaseUpdate: current.firstBaseUpdate,
			lastBaseUpdate: current.lastBaseUpdate,
			shared: current.shared,
			callbacks: null
		});
	}
	function createUpdate(lane) {
		return {
			lane,
			tag: 0,
			payload: null,
			callback: null,
			next: null
		};
	}
	function enqueueUpdate(fiber, update, lane) {
		var updateQueue = fiber.updateQueue;
		if (null === updateQueue) return null;
		updateQueue = updateQueue.shared;
		if (0 !== (executionContext & 2)) {
			var pending = updateQueue.pending;
			null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
			updateQueue.pending = update;
			update = getRootForUpdatedFiber(fiber);
			markUpdateLaneFromFiberToRoot(fiber, null, lane);
			return update;
		}
		enqueueUpdate$1(fiber, updateQueue, update, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function entangleTransitions(root, fiber, lane) {
		fiber = fiber.updateQueue;
		if (null !== fiber && (fiber = fiber.shared, 0 !== (lane & 4194048))) {
			var queueLanes = fiber.lanes;
			queueLanes &= root.pendingLanes;
			lane |= queueLanes;
			fiber.lanes = lane;
			markRootEntangled(root, lane);
		}
	}
	function enqueueCapturedUpdate(workInProgress, capturedUpdate) {
		var queue = workInProgress.updateQueue, current = workInProgress.alternate;
		if (null !== current && (current = current.updateQueue, queue === current)) {
			var newFirst = null, newLast = null;
			queue = queue.firstBaseUpdate;
			if (null !== queue) {
				do {
					var clone = {
						lane: queue.lane,
						tag: queue.tag,
						payload: queue.payload,
						callback: null,
						next: null
					};
					null === newLast ? newFirst = newLast = clone : newLast = newLast.next = clone;
					queue = queue.next;
				} while (null !== queue);
				null === newLast ? newFirst = newLast = capturedUpdate : newLast = newLast.next = capturedUpdate;
			} else newFirst = newLast = capturedUpdate;
			queue = {
				baseState: current.baseState,
				firstBaseUpdate: newFirst,
				lastBaseUpdate: newLast,
				shared: current.shared,
				callbacks: current.callbacks
			};
			workInProgress.updateQueue = queue;
			return;
		}
		workInProgress = queue.lastBaseUpdate;
		null === workInProgress ? queue.firstBaseUpdate = capturedUpdate : workInProgress.next = capturedUpdate;
		queue.lastBaseUpdate = capturedUpdate;
	}
	var didReadFromEntangledAsyncAction = !1;
	function suspendIfUpdateReadFromEntangledAsyncAction() {
		if (didReadFromEntangledAsyncAction) {
			var entangledActionThenable = currentEntangledActionThenable;
			if (null !== entangledActionThenable) throw entangledActionThenable;
		}
	}
	function processUpdateQueue(workInProgress$jscomp$0, props, instance$jscomp$0, renderLanes) {
		didReadFromEntangledAsyncAction = !1;
		var queue = workInProgress$jscomp$0.updateQueue;
		hasForceUpdate = !1;
		var firstBaseUpdate = queue.firstBaseUpdate, lastBaseUpdate = queue.lastBaseUpdate, pendingQueue = queue.shared.pending;
		if (null !== pendingQueue) {
			queue.shared.pending = null;
			var lastPendingUpdate = pendingQueue, firstPendingUpdate = lastPendingUpdate.next;
			lastPendingUpdate.next = null;
			null === lastBaseUpdate ? firstBaseUpdate = firstPendingUpdate : lastBaseUpdate.next = firstPendingUpdate;
			lastBaseUpdate = lastPendingUpdate;
			var current = workInProgress$jscomp$0.alternate;
			null !== current && (current = current.updateQueue, pendingQueue = current.lastBaseUpdate, pendingQueue !== lastBaseUpdate && (null === pendingQueue ? current.firstBaseUpdate = firstPendingUpdate : pendingQueue.next = firstPendingUpdate, current.lastBaseUpdate = lastPendingUpdate));
		}
		if (null !== firstBaseUpdate) {
			var newState = queue.baseState;
			lastBaseUpdate = 0;
			current = firstPendingUpdate = lastPendingUpdate = null;
			pendingQueue = firstBaseUpdate;
			do {
				var updateLane = pendingQueue.lane & -536870913, isHiddenUpdate = updateLane !== pendingQueue.lane;
				if (isHiddenUpdate ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes & updateLane) === updateLane) {
					0 !== updateLane && updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction = !0);
					null !== current && (current = current.next = {
						lane: 0,
						tag: pendingQueue.tag,
						payload: pendingQueue.payload,
						callback: null,
						next: null
					});
					a: {
						var workInProgress = workInProgress$jscomp$0, update = pendingQueue;
						updateLane = props;
						var instance = instance$jscomp$0;
						switch (update.tag) {
							case 1:
								workInProgress = update.payload;
								if ("function" === typeof workInProgress) {
									newState = workInProgress.call(instance, newState, updateLane);
									break a;
								}
								newState = workInProgress;
								break a;
							case 3: workInProgress.flags = workInProgress.flags & -65537 | 128;
							case 0:
								workInProgress = update.payload;
								updateLane = "function" === typeof workInProgress ? workInProgress.call(instance, newState, updateLane) : workInProgress;
								if (null === updateLane || void 0 === updateLane) break a;
								newState = assign({}, newState, updateLane);
								break a;
							case 2: hasForceUpdate = !0;
						}
					}
					updateLane = pendingQueue.callback;
					null !== updateLane && (workInProgress$jscomp$0.flags |= 64, isHiddenUpdate && (workInProgress$jscomp$0.flags |= 8192), isHiddenUpdate = queue.callbacks, null === isHiddenUpdate ? queue.callbacks = [updateLane] : isHiddenUpdate.push(updateLane));
				} else isHiddenUpdate = {
					lane: updateLane,
					tag: pendingQueue.tag,
					payload: pendingQueue.payload,
					callback: pendingQueue.callback,
					next: null
				}, null === current ? (firstPendingUpdate = current = isHiddenUpdate, lastPendingUpdate = newState) : current = current.next = isHiddenUpdate, lastBaseUpdate |= updateLane;
				pendingQueue = pendingQueue.next;
				if (null === pendingQueue) if (pendingQueue = queue.shared.pending, null === pendingQueue) break;
				else isHiddenUpdate = pendingQueue, pendingQueue = isHiddenUpdate.next, isHiddenUpdate.next = null, queue.lastBaseUpdate = isHiddenUpdate, queue.shared.pending = null;
			} while (1);
			null === current && (lastPendingUpdate = newState);
			queue.baseState = lastPendingUpdate;
			queue.firstBaseUpdate = firstPendingUpdate;
			queue.lastBaseUpdate = current;
			null === firstBaseUpdate && (queue.shared.lanes = 0);
			workInProgressRootSkippedLanes |= lastBaseUpdate;
			workInProgress$jscomp$0.lanes = lastBaseUpdate;
			workInProgress$jscomp$0.memoizedState = newState;
		}
	}
	function callCallback(callback, context) {
		if ("function" !== typeof callback) throw Error(formatProdErrorMessage(191, callback));
		callback.call(context);
	}
	function commitCallbacks(updateQueue, context) {
		var callbacks = updateQueue.callbacks;
		if (null !== callbacks) for (updateQueue.callbacks = null, updateQueue = 0; updateQueue < callbacks.length; updateQueue++) callCallback(callbacks[updateQueue], context);
	}
	var currentTreeHiddenStackCursor = createCursor(null);
	var prevEntangledRenderLanesCursor = createCursor(0);
	function pushHiddenContext(fiber, context) {
		fiber = entangledRenderLanes;
		push(prevEntangledRenderLanesCursor, fiber);
		push(currentTreeHiddenStackCursor, context);
		entangledRenderLanes = fiber | context.baseLanes;
	}
	function reuseHiddenContextOnStack() {
		push(prevEntangledRenderLanesCursor, entangledRenderLanes);
		push(currentTreeHiddenStackCursor, currentTreeHiddenStackCursor.current);
	}
	function popHiddenContext() {
		entangledRenderLanes = prevEntangledRenderLanesCursor.current;
		pop(currentTreeHiddenStackCursor);
		pop(prevEntangledRenderLanesCursor);
	}
	var suspenseHandlerStackCursor = createCursor(null);
	var shellBoundary = null;
	function pushPrimaryTreeSuspenseHandler(handler) {
		var current = handler.alternate;
		push(suspenseStackCursor, suspenseStackCursor.current & 1);
		push(suspenseHandlerStackCursor, handler);
		null === shellBoundary && (null === current || null !== currentTreeHiddenStackCursor.current ? shellBoundary = handler : null !== current.memoizedState && (shellBoundary = handler));
	}
	function pushDehydratedActivitySuspenseHandler(fiber) {
		push(suspenseStackCursor, suspenseStackCursor.current);
		push(suspenseHandlerStackCursor, fiber);
		null === shellBoundary && (shellBoundary = fiber);
	}
	function pushOffscreenSuspenseHandler(fiber) {
		22 === fiber.tag ? (push(suspenseStackCursor, suspenseStackCursor.current), push(suspenseHandlerStackCursor, fiber), null === shellBoundary && (shellBoundary = fiber)) : reuseSuspenseHandlerOnStack();
	}
	function reuseSuspenseHandlerOnStack() {
		push(suspenseStackCursor, suspenseStackCursor.current);
		push(suspenseHandlerStackCursor, suspenseHandlerStackCursor.current);
	}
	function popSuspenseHandler(fiber) {
		pop(suspenseHandlerStackCursor);
		shellBoundary === fiber && (shellBoundary = null);
		pop(suspenseStackCursor);
	}
	var suspenseStackCursor = createCursor(0);
	function pushSuspenseListContext(fiber, newContext) {
		push(suspenseHandlerStackCursor, suspenseHandlerStackCursor.current);
		push(suspenseStackCursor, newContext);
	}
	function popSuspenseListContext(fiber) {
		pop(suspenseStackCursor);
		pop(suspenseHandlerStackCursor);
		shellBoundary === fiber && (shellBoundary = null);
	}
	function findFirstSuspended(row) {
		for (var node = row; null !== node;) {
			if (13 === node.tag) {
				var state = node.memoizedState;
				if (null !== state && (state = state.dehydrated, null === state || isSuspenseInstancePending(state) || isSuspenseInstanceFallback(state))) return node;
			} else if (19 === node.tag && "independent" !== node.memoizedProps.revealOrder) {
				if (0 !== (node.flags & 128)) return node;
			} else if (null !== node.child) {
				node.child.return = node;
				node = node.child;
				continue;
			}
			if (node === row) break;
			for (; null === node.sibling;) {
				if (null === node.return || node.return === row) return null;
				node = node.return;
			}
			node.sibling.return = node.return;
			node = node.sibling;
		}
		return null;
	}
	var renderLanes = 0;
	var currentlyRenderingFiber = null;
	var currentHook = null;
	var workInProgressHook = null;
	var didScheduleRenderPhaseUpdate = !1;
	var didScheduleRenderPhaseUpdateDuringThisPass = !1;
	var shouldDoubleInvokeUserFnsInHooksDEV = !1;
	var localIdCounter = 0;
	var thenableIndexCounter = 0;
	var thenableState = null;
	var globalClientIdCounter = 0;
	function throwInvalidHookError() {
		throw Error(formatProdErrorMessage(321));
	}
	function areHookInputsEqual(nextDeps, prevDeps) {
		if (null === prevDeps) return !1;
		for (var i = 0; i < prevDeps.length && i < nextDeps.length; i++) if (!objectIs(nextDeps[i], prevDeps[i])) return !1;
		return !0;
	}
	function renderWithHooks(current, workInProgress, Component, props, secondArg, nextRenderLanes) {
		renderLanes = nextRenderLanes;
		currentlyRenderingFiber = workInProgress;
		workInProgress.memoizedState = null;
		workInProgress.updateQueue = null;
		workInProgress.lanes = 0;
		ReactSharedInternals.H = null === current || null === current.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate;
		shouldDoubleInvokeUserFnsInHooksDEV = !1;
		nextRenderLanes = Component(props, secondArg);
		shouldDoubleInvokeUserFnsInHooksDEV = !1;
		didScheduleRenderPhaseUpdateDuringThisPass && (nextRenderLanes = renderWithHooksAgain(workInProgress, Component, props, secondArg));
		finishRenderingHooks(current);
		return nextRenderLanes;
	}
	function finishRenderingHooks(current) {
		ReactSharedInternals.H = ContextOnlyDispatcher;
		var didRenderTooFewHooks = null !== currentHook && null !== currentHook.next;
		renderLanes = 0;
		workInProgressHook = currentHook = currentlyRenderingFiber = null;
		didScheduleRenderPhaseUpdate = !1;
		thenableIndexCounter = 0;
		thenableState = null;
		if (didRenderTooFewHooks) throw Error(formatProdErrorMessage(300));
		null === current || didReceiveUpdate || (current = current.dependencies, null !== current && checkIfContextChanged(current) && (didReceiveUpdate = !0));
	}
	function renderWithHooksAgain(workInProgress, Component, props, secondArg) {
		currentlyRenderingFiber = workInProgress;
		var numberOfReRenders = 0;
		do {
			didScheduleRenderPhaseUpdateDuringThisPass && (thenableState = null);
			thenableIndexCounter = 0;
			didScheduleRenderPhaseUpdateDuringThisPass = !1;
			if (25 <= numberOfReRenders) throw Error(formatProdErrorMessage(301));
			numberOfReRenders += 1;
			workInProgressHook = currentHook = null;
			if (null != workInProgress.updateQueue) {
				var children = workInProgress.updateQueue;
				children.lastEffect = null;
				children.events = null;
				children.stores = null;
				null != children.memoCache && (children.memoCache.index = 0);
			}
			ReactSharedInternals.H = HooksDispatcherOnRerender;
			children = Component(props, secondArg);
		} while (didScheduleRenderPhaseUpdateDuringThisPass);
		return children;
	}
	function TransitionAwareHostComponent() {
		var dispatcher = ReactSharedInternals.H, maybeThenable = dispatcher.useState()[0];
		maybeThenable = "function" === typeof maybeThenable.then ? useThenable(maybeThenable) : maybeThenable;
		dispatcher = dispatcher.useState()[0];
		(null !== currentHook ? currentHook.memoizedState : null) !== dispatcher && (currentlyRenderingFiber.flags |= 1024);
		return maybeThenable;
	}
	function checkDidRenderIdHook() {
		var didRenderIdHook = 0 !== localIdCounter;
		localIdCounter = 0;
		return didRenderIdHook;
	}
	function bailoutHooks(current, workInProgress, lanes) {
		workInProgress.updateQueue = current.updateQueue;
		workInProgress.flags &= -2053;
		current.lanes &= ~lanes;
	}
	function resetHooksOnUnwind(workInProgress) {
		if (didScheduleRenderPhaseUpdate) {
			for (workInProgress = workInProgress.memoizedState; null !== workInProgress;) {
				var queue = workInProgress.queue;
				null !== queue && (queue.pending = null);
				workInProgress = workInProgress.next;
			}
			didScheduleRenderPhaseUpdate = !1;
		}
		renderLanes = 0;
		workInProgressHook = currentHook = currentlyRenderingFiber = null;
		didScheduleRenderPhaseUpdateDuringThisPass = !1;
		thenableIndexCounter = localIdCounter = 0;
		thenableState = null;
	}
	function mountWorkInProgressHook() {
		var hook = {
			memoizedState: null,
			baseState: null,
			baseQueue: null,
			queue: null,
			next: null
		};
		null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = hook : workInProgressHook = workInProgressHook.next = hook;
		return workInProgressHook;
	}
	function updateWorkInProgressHook() {
		if (null === currentHook) {
			var nextCurrentHook = currentlyRenderingFiber.alternate;
			nextCurrentHook = null !== nextCurrentHook ? nextCurrentHook.memoizedState : null;
		} else nextCurrentHook = currentHook.next;
		var nextWorkInProgressHook = null === workInProgressHook ? currentlyRenderingFiber.memoizedState : workInProgressHook.next;
		if (null !== nextWorkInProgressHook) workInProgressHook = nextWorkInProgressHook, currentHook = nextCurrentHook;
		else {
			if (null === nextCurrentHook) {
				if (null === currentlyRenderingFiber.alternate) throw Error(formatProdErrorMessage(467));
				throw Error(formatProdErrorMessage(310));
			}
			currentHook = nextCurrentHook;
			nextCurrentHook = {
				memoizedState: currentHook.memoizedState,
				baseState: currentHook.baseState,
				baseQueue: currentHook.baseQueue,
				queue: currentHook.queue,
				next: null
			};
			null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = nextCurrentHook : workInProgressHook = workInProgressHook.next = nextCurrentHook;
		}
		return workInProgressHook;
	}
	function createFunctionComponentUpdateQueue() {
		return {
			lastEffect: null,
			events: null,
			stores: null,
			memoCache: null
		};
	}
	function useThenable(thenable) {
		var index = thenableIndexCounter;
		thenableIndexCounter += 1;
		null === thenableState && (thenableState = []);
		thenable = trackUsedThenable(thenableState, thenable, index);
		index = currentlyRenderingFiber;
		null === (null === workInProgressHook ? index.memoizedState : workInProgressHook.next) && (index = index.alternate, ReactSharedInternals.H = null === index || null === index.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate);
		return thenable;
	}
	function use(usable) {
		if (null !== usable && "object" === typeof usable) {
			if ("function" === typeof usable.then) return useThenable(usable);
			if (usable.$$typeof === REACT_RECOVERABLE_TYPE) return;
			if (usable.$$typeof === REACT_CONTEXT_TYPE) return readContext(usable);
		}
		throw Error(formatProdErrorMessage(438, String(usable)));
	}
	function useMemoCache(size) {
		var memoCache = null, updateQueue = currentlyRenderingFiber.updateQueue;
		null !== updateQueue && (memoCache = updateQueue.memoCache);
		if (null == memoCache) {
			var current = currentlyRenderingFiber.alternate;
			null !== current && (current = current.updateQueue, null !== current && (current = current.memoCache, null != current && (memoCache = {
				data: current.data.map(function(array) {
					return array.slice();
				}),
				index: 0
			})));
		}
		memoCache ??= {
			data: [],
			index: 0
		};
		null === updateQueue && (updateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = updateQueue);
		updateQueue.memoCache = memoCache;
		updateQueue = memoCache.data[memoCache.index];
		if (void 0 === updateQueue) for (updateQueue = memoCache.data[memoCache.index] = Array(size), current = 0; current < size; current++) updateQueue[current] = REACT_MEMO_CACHE_SENTINEL;
		memoCache.index++;
		return updateQueue;
	}
	function basicStateReducer(state, action) {
		return "function" === typeof action ? action(state) : action;
	}
	function updateReducer(reducer) {
		return updateReducerImpl(updateWorkInProgressHook(), currentHook, reducer);
	}
	function updateReducerImpl(hook, current, reducer) {
		var queue = hook.queue;
		if (null === queue) throw Error(formatProdErrorMessage(311));
		queue.lastRenderedReducer = reducer;
		var baseQueue = hook.baseQueue, pendingQueue = queue.pending;
		if (null !== pendingQueue) {
			if (null !== baseQueue) {
				var baseFirst = baseQueue.next;
				baseQueue.next = pendingQueue.next;
				pendingQueue.next = baseFirst;
			}
			current.baseQueue = baseQueue = pendingQueue;
			queue.pending = null;
		}
		pendingQueue = hook.baseState;
		if (null === baseQueue) hook.memoizedState = pendingQueue;
		else {
			current = baseQueue.next;
			var newBaseQueueFirst = baseFirst = null, newBaseQueueLast = null, update = current, didReadFromEntangledAsyncAction$64 = !1;
			do {
				var updateLane = update.lane & -536870913;
				if (updateLane !== update.lane ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes & updateLane) === updateLane) {
					var revertLane = update.revertLane;
					if (0 === revertLane) null !== newBaseQueueLast && (newBaseQueueLast = newBaseQueueLast.next = {
						lane: 0,
						revertLane: 0,
						gesture: null,
						action: update.action,
						hasEagerState: update.hasEagerState,
						eagerState: update.eagerState,
						next: null
					}), updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction$64 = !0);
					else if ((renderLanes & revertLane) === revertLane) {
						update = update.next;
						revertLane === currentEntangledLane && (didReadFromEntangledAsyncAction$64 = !0);
						continue;
					} else updateLane = {
						lane: 0,
						revertLane: update.revertLane,
						gesture: null,
						action: update.action,
						hasEagerState: update.hasEagerState,
						eagerState: update.eagerState,
						next: null
					}, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = updateLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = updateLane, currentlyRenderingFiber.lanes |= revertLane, workInProgressRootSkippedLanes |= revertLane;
					updateLane = update.action;
					shouldDoubleInvokeUserFnsInHooksDEV && reducer(pendingQueue, updateLane);
					pendingQueue = update.hasEagerState ? update.eagerState : reducer(pendingQueue, updateLane);
				} else revertLane = {
					lane: updateLane,
					revertLane: update.revertLane,
					gesture: update.gesture,
					action: update.action,
					hasEagerState: update.hasEagerState,
					eagerState: update.eagerState,
					next: null
				}, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = revertLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = revertLane, currentlyRenderingFiber.lanes |= updateLane, workInProgressRootSkippedLanes |= updateLane;
				update = update.next;
			} while (null !== update && update !== current);
			null === newBaseQueueLast ? baseFirst = pendingQueue : newBaseQueueLast.next = newBaseQueueFirst;
			if (!objectIs(pendingQueue, hook.memoizedState) && (didReceiveUpdate = !0, didReadFromEntangledAsyncAction$64 && (reducer = currentEntangledActionThenable, null !== reducer))) throw reducer;
			hook.memoizedState = pendingQueue;
			hook.baseState = baseFirst;
			hook.baseQueue = newBaseQueueLast;
			queue.lastRenderedState = pendingQueue;
		}
		null === baseQueue && (queue.lanes = 0);
		return [hook.memoizedState, queue.dispatch];
	}
	function rerenderReducer(reducer) {
		var hook = updateWorkInProgressHook(), queue = hook.queue;
		if (null === queue) throw Error(formatProdErrorMessage(311));
		queue.lastRenderedReducer = reducer;
		var dispatch = queue.dispatch, lastRenderPhaseUpdate = queue.pending, newState = hook.memoizedState;
		if (null !== lastRenderPhaseUpdate) {
			queue.pending = null;
			var update = lastRenderPhaseUpdate = lastRenderPhaseUpdate.next;
			do
				newState = reducer(newState, update.action), update = update.next;
			while (update !== lastRenderPhaseUpdate);
			objectIs(newState, hook.memoizedState) || (didReceiveUpdate = !0);
			hook.memoizedState = newState;
			null === hook.baseQueue && (hook.baseState = newState);
			queue.lastRenderedState = newState;
		}
		return [newState, dispatch];
	}
	function updateSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) {
		var fiber = currentlyRenderingFiber, hook = updateWorkInProgressHook(), isHydrating$jscomp$0 = isHydrating;
		if (isHydrating$jscomp$0) {
			if (void 0 === getServerSnapshot) throw Error(formatProdErrorMessage(407));
			getServerSnapshot = getServerSnapshot();
		} else getServerSnapshot = getSnapshot();
		var snapshotChanged = !objectIs((currentHook || hook).memoizedState, getServerSnapshot);
		snapshotChanged && (hook.memoizedState = getServerSnapshot, didReceiveUpdate = !0);
		hook = hook.queue;
		updateEffect(subscribeToStore.bind(null, fiber, hook, subscribe), [subscribe]);
		subscribe = hook.getSnapshot !== getSnapshot || snapshotChanged || null !== workInProgressHook && 0 !== (workInProgressHook.memoizedState.tag & 1);
		pushSimpleEffect(subscribe ? 9 : 8, { destroy: void 0 }, updateStoreInstance.bind(null, fiber, hook, getServerSnapshot, getSnapshot), null);
		if (subscribe) {
			fiber.flags |= 2048;
			if (null === workInProgressRoot) throw Error(formatProdErrorMessage(349));
			isHydrating$jscomp$0 || 0 !== (renderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
		}
		return getServerSnapshot;
	}
	function pushStoreConsistencyCheck(fiber, getSnapshot, renderedSnapshot) {
		fiber.flags |= 16384;
		fiber = {
			getSnapshot,
			value: renderedSnapshot
		};
		getSnapshot = currentlyRenderingFiber.updateQueue;
		null === getSnapshot ? (getSnapshot = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = getSnapshot, getSnapshot.stores = [fiber]) : (renderedSnapshot = getSnapshot.stores, null === renderedSnapshot ? getSnapshot.stores = [fiber] : renderedSnapshot.push(fiber));
	}
	function updateStoreInstance(fiber, inst, nextSnapshot, getSnapshot) {
		inst.value = nextSnapshot;
		inst.getSnapshot = getSnapshot;
		checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
	}
	function subscribeToStore(fiber, inst, subscribe) {
		return subscribe(function() {
			checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
		});
	}
	function checkIfSnapshotChanged(inst) {
		var latestGetSnapshot = inst.getSnapshot;
		inst = inst.value;
		try {
			var nextValue = latestGetSnapshot();
			return !objectIs(inst, nextValue);
		} catch (error) {
			return !0;
		}
	}
	function forceStoreRerender(fiber) {
		var root = enqueueConcurrentRenderForLane(fiber, 2);
		null !== root && scheduleUpdateOnFiber(root, fiber, 2);
	}
	function mountStateImpl(initialState) {
		var hook = mountWorkInProgressHook();
		if ("function" === typeof initialState) {
			var initialStateInitializer = initialState;
			initialState = initialStateInitializer();
			if (shouldDoubleInvokeUserFnsInHooksDEV) {
				setIsStrictModeForDevtools(!0);
				try {
					initialStateInitializer();
				} finally {
					setIsStrictModeForDevtools(!1);
				}
			}
		}
		hook.memoizedState = hook.baseState = initialState;
		hook.queue = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: basicStateReducer,
			lastRenderedState: initialState
		};
		return hook;
	}
	function updateOptimisticImpl(hook, current, passthrough, reducer) {
		hook.baseState = passthrough;
		return updateReducerImpl(hook, currentHook, "function" === typeof reducer ? reducer : basicStateReducer);
	}
	function dispatchActionState(fiber, actionQueue, setPendingState, setState, payload) {
		if (isRenderPhaseUpdate(fiber)) throw Error(formatProdErrorMessage(485));
		fiber = actionQueue.action;
		if (null !== fiber) {
			var actionNode = {
				payload,
				action: fiber,
				next: null,
				isTransition: !0,
				status: "pending",
				value: null,
				reason: null,
				listeners: [],
				then: function(listener) {
					actionNode.listeners.push(listener);
				}
			};
			null !== ReactSharedInternals.T ? setPendingState(!0) : actionNode.isTransition = !1;
			setState(actionNode);
			setPendingState = actionQueue.pending;
			null === setPendingState ? (actionNode.next = actionQueue.pending = actionNode, runActionStateAction(actionQueue, actionNode)) : (actionNode.next = setPendingState.next, actionQueue.pending = setPendingState.next = actionNode);
		}
	}
	function runActionStateAction(actionQueue, node) {
		var action = node.action, payload = node.payload, prevState = actionQueue.state;
		if (node.isTransition) {
			var prevTransition = ReactSharedInternals.T, currentTransition = {};
			currentTransition.types = null !== prevTransition ? prevTransition.types : null;
			ReactSharedInternals.T = currentTransition;
			try {
				var returnValue = action(prevState, payload), onStartTransitionFinish = ReactSharedInternals.S;
				null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
				handleActionReturnValue(actionQueue, node, returnValue);
			} catch (error) {
				onActionError(actionQueue, node, error);
			} finally {
				null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
			}
		} else try {
			prevTransition = action(prevState, payload), handleActionReturnValue(actionQueue, node, prevTransition);
		} catch (error$70) {
			onActionError(actionQueue, node, error$70);
		}
	}
	function handleActionReturnValue(actionQueue, node, returnValue) {
		null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then ? returnValue.then(function(nextState) {
			onActionSuccess(actionQueue, node, nextState);
		}, function(error) {
			return onActionError(actionQueue, node, error);
		}) : onActionSuccess(actionQueue, node, returnValue);
	}
	function onActionSuccess(actionQueue, actionNode, nextState) {
		actionNode.status = "fulfilled";
		actionNode.value = nextState;
		notifyActionListeners(actionNode);
		actionQueue.state = nextState;
		actionNode = actionQueue.pending;
		null !== actionNode && (nextState = actionNode.next, nextState === actionNode ? actionQueue.pending = null : (nextState = nextState.next, actionNode.next = nextState, runActionStateAction(actionQueue, nextState)));
	}
	function onActionError(actionQueue, actionNode, error) {
		var last = actionQueue.pending;
		actionQueue.pending = null;
		if (null !== last) {
			last = last.next;
			do
				actionNode.status = "rejected", actionNode.reason = error, notifyActionListeners(actionNode), actionNode = actionNode.next;
			while (actionNode !== last);
		}
		actionQueue.action = null;
	}
	function notifyActionListeners(actionNode) {
		actionNode = actionNode.listeners;
		for (var i = 0; i < actionNode.length; i++) (0, actionNode[i])();
	}
	function actionStateReducer(oldState, newState) {
		return newState;
	}
	function mountActionState(action, initialStateProp) {
		if (isHydrating) {
			var ssrFormState = workInProgressRoot.formState;
			if (null !== ssrFormState) {
				a: {
					var JSCompiler_inline_result = currentlyRenderingFiber;
					if (isHydrating) {
						if (nextHydratableInstance) {
							b: {
								var JSCompiler_inline_result$jscomp$0 = nextHydratableInstance;
								for (var inRootOrSingleton = rootOrSingletonContext; 8 !== JSCompiler_inline_result$jscomp$0.nodeType;) {
									if (!inRootOrSingleton) {
										JSCompiler_inline_result$jscomp$0 = null;
										break b;
									}
									JSCompiler_inline_result$jscomp$0 = getNextHydratable(JSCompiler_inline_result$jscomp$0.nextSibling);
									if (null === JSCompiler_inline_result$jscomp$0) {
										JSCompiler_inline_result$jscomp$0 = null;
										break b;
									}
								}
								inRootOrSingleton = JSCompiler_inline_result$jscomp$0.data;
								JSCompiler_inline_result$jscomp$0 = "F!" === inRootOrSingleton || "F" === inRootOrSingleton ? JSCompiler_inline_result$jscomp$0 : null;
							}
							if (JSCompiler_inline_result$jscomp$0) {
								nextHydratableInstance = getNextHydratable(JSCompiler_inline_result$jscomp$0.nextSibling);
								JSCompiler_inline_result = "F!" === JSCompiler_inline_result$jscomp$0.data;
								break a;
							}
						}
						throwOnHydrationMismatch(JSCompiler_inline_result);
					}
					JSCompiler_inline_result = !1;
				}
				JSCompiler_inline_result && (initialStateProp = ssrFormState[0]);
			}
		}
		ssrFormState = mountWorkInProgressHook();
		ssrFormState.memoizedState = ssrFormState.baseState = initialStateProp;
		JSCompiler_inline_result = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: actionStateReducer,
			lastRenderedState: initialStateProp
		};
		ssrFormState.queue = JSCompiler_inline_result;
		ssrFormState = dispatchSetState.bind(null, currentlyRenderingFiber, JSCompiler_inline_result);
		JSCompiler_inline_result.dispatch = ssrFormState;
		JSCompiler_inline_result = mountStateImpl(!1);
		inRootOrSingleton = dispatchOptimisticSetState.bind(null, currentlyRenderingFiber, !1, JSCompiler_inline_result.queue);
		JSCompiler_inline_result = mountWorkInProgressHook();
		JSCompiler_inline_result$jscomp$0 = {
			state: initialStateProp,
			dispatch: null,
			action,
			pending: null
		};
		JSCompiler_inline_result.queue = JSCompiler_inline_result$jscomp$0;
		ssrFormState = dispatchActionState.bind(null, currentlyRenderingFiber, JSCompiler_inline_result$jscomp$0, inRootOrSingleton, ssrFormState);
		JSCompiler_inline_result$jscomp$0.dispatch = ssrFormState;
		JSCompiler_inline_result.memoizedState = action;
		return [
			initialStateProp,
			ssrFormState,
			!1
		];
	}
	function updateActionState(action) {
		return updateActionStateImpl(updateWorkInProgressHook(), currentHook, action);
	}
	function updateActionStateImpl(stateHook, currentStateHook, action) {
		currentStateHook = updateReducerImpl(stateHook, currentStateHook, actionStateReducer)[0];
		stateHook = updateReducer(basicStateReducer)[0];
		if ("object" === typeof currentStateHook && null !== currentStateHook && "function" === typeof currentStateHook.then) try {
			var state = useThenable(currentStateHook);
		} catch (x) {
			if (x === SuspenseException) throw SuspenseActionException;
			throw x;
		}
		else state = currentStateHook;
		currentStateHook = updateWorkInProgressHook();
		var actionQueue = currentStateHook.queue, dispatch = actionQueue.dispatch;
		action !== currentStateHook.memoizedState && (currentlyRenderingFiber.flags |= 2048, pushSimpleEffect(9, { destroy: void 0 }, actionStateActionEffect.bind(null, actionQueue, action), null));
		return [
			state,
			dispatch,
			stateHook
		];
	}
	function actionStateActionEffect(actionQueue, action) {
		actionQueue.action = action;
	}
	function rerenderActionState(action) {
		var stateHook = updateWorkInProgressHook(), currentStateHook = currentHook;
		if (null !== currentStateHook) return updateActionStateImpl(stateHook, currentStateHook, action);
		updateWorkInProgressHook();
		stateHook = stateHook.memoizedState;
		currentStateHook = updateWorkInProgressHook();
		var dispatch = currentStateHook.queue.dispatch;
		currentStateHook.memoizedState = action;
		return [
			stateHook,
			dispatch,
			!1
		];
	}
	function pushSimpleEffect(tag, inst, create, deps) {
		tag = {
			tag,
			create,
			deps,
			inst,
			next: null
		};
		inst = currentlyRenderingFiber.updateQueue;
		null === inst && (inst = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = inst);
		create = inst.lastEffect;
		null === create ? inst.lastEffect = tag.next = tag : (deps = create.next, create.next = tag, tag.next = deps, inst.lastEffect = tag);
		return tag;
	}
	function updateRef() {
		return updateWorkInProgressHook().memoizedState;
	}
	function mountEffectImpl(fiberFlags, hookFlags, create, deps) {
		var hook = mountWorkInProgressHook();
		currentlyRenderingFiber.flags |= fiberFlags;
		hook.memoizedState = pushSimpleEffect(1 | hookFlags, { destroy: void 0 }, create, void 0 === deps ? null : deps);
	}
	function updateEffectImpl(fiberFlags, hookFlags, create, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var inst = hook.memoizedState.inst;
		null !== currentHook && null !== deps && areHookInputsEqual(deps, currentHook.memoizedState.deps) ? hook.memoizedState = pushSimpleEffect(hookFlags, inst, create, deps) : (currentlyRenderingFiber.flags |= fiberFlags, hook.memoizedState = pushSimpleEffect(1 | hookFlags, inst, create, deps));
	}
	function mountEffect(create, deps) {
		mountEffectImpl(8390656, 8, create, deps);
	}
	function updateEffect(create, deps) {
		updateEffectImpl(2048, 8, create, deps);
	}
	function useEffectEventImpl(payload) {
		currentlyRenderingFiber.flags |= 4;
		var componentUpdateQueue = currentlyRenderingFiber.updateQueue;
		if (null === componentUpdateQueue) componentUpdateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = componentUpdateQueue, componentUpdateQueue.events = [payload];
		else {
			var events = componentUpdateQueue.events;
			null === events ? componentUpdateQueue.events = [payload] : events.push(payload);
		}
	}
	function updateEvent(callback) {
		var ref = updateWorkInProgressHook().memoizedState;
		useEffectEventImpl({
			ref,
			nextImpl: callback
		});
		return function() {
			if (0 !== (executionContext & 2)) throw Error(formatProdErrorMessage(440));
			return ref.impl.apply(void 0, arguments);
		};
	}
	function updateInsertionEffect(create, deps) {
		return updateEffectImpl(4, 2, create, deps);
	}
	function updateLayoutEffect(create, deps) {
		return updateEffectImpl(4, 4, create, deps);
	}
	function imperativeHandleEffect(create, ref) {
		if ("function" === typeof ref) {
			create = create();
			var refCleanup = ref(create);
			return function() {
				"function" === typeof refCleanup ? refCleanup() : ref(null);
			};
		}
		if (null !== ref && void 0 !== ref) return create = create(), ref.current = create, function() {
			ref.current = null;
		};
	}
	function updateImperativeHandle(ref, create, deps) {
		deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
		updateEffectImpl(4, 4, imperativeHandleEffect.bind(null, create, ref), deps);
	}
	function mountDebugValue() {}
	function updateCallback(callback, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var prevState = hook.memoizedState;
		if (null !== deps && areHookInputsEqual(deps, prevState[1])) return prevState[0];
		hook.memoizedState = [callback, deps];
		return callback;
	}
	function updateMemo(nextCreate, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var prevState = hook.memoizedState;
		if (null !== deps && areHookInputsEqual(deps, prevState[1])) return prevState[0];
		prevState = nextCreate();
		if (shouldDoubleInvokeUserFnsInHooksDEV) {
			setIsStrictModeForDevtools(!0);
			try {
				nextCreate();
			} finally {
				setIsStrictModeForDevtools(!1);
			}
		}
		hook.memoizedState = [prevState, deps];
		return prevState;
	}
	function mountDeferredValueImpl(hook, value, initialValue) {
		if (void 0 === initialValue || 0 !== (renderLanes & 0x40000000) && 0 === (workInProgressRootRenderLanes & 261930)) return hook.memoizedState = value;
		hook.memoizedState = initialValue;
		hook = requestDeferredLane();
		currentlyRenderingFiber.lanes |= hook;
		workInProgressRootSkippedLanes |= hook;
		return initialValue;
	}
	function updateDeferredValueImpl(hook, prevValue, value, initialValue) {
		if (objectIs(value, prevValue)) return value;
		if (null !== currentTreeHiddenStackCursor.current) return hook = mountDeferredValueImpl(hook, value, initialValue), objectIs(hook, prevValue) || (didReceiveUpdate = !0), hook;
		if (0 === (renderLanes & 106) || 0 !== (renderLanes & 0x40000000) && 0 === (workInProgressRootRenderLanes & 261930)) return didReceiveUpdate = !0, hook.memoizedState = value;
		hook = requestDeferredLane();
		currentlyRenderingFiber.lanes |= hook;
		workInProgressRootSkippedLanes |= hook;
		return prevValue;
	}
	function startTransition(fiber, queue, pendingState, finishedState, callback) {
		var previousPriority = ReactDOMSharedInternals.p;
		ReactDOMSharedInternals.p = 0 !== previousPriority && 8 > previousPriority ? previousPriority : 8;
		var prevTransition = ReactSharedInternals.T, currentTransition = {};
		currentTransition.types = null !== prevTransition ? prevTransition.types : null;
		ReactSharedInternals.T = currentTransition;
		dispatchOptimisticSetState(fiber, !1, queue, pendingState);
		try {
			var returnValue = callback(), onStartTransitionFinish = ReactSharedInternals.S;
			null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
			if (null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then) dispatchSetStateInternal(fiber, queue, chainThenableValue(returnValue, finishedState), requestUpdateLane(fiber));
			else dispatchSetStateInternal(fiber, queue, finishedState, requestUpdateLane(fiber));
		} catch (error) {
			dispatchSetStateInternal(fiber, queue, {
				then: function() {},
				status: "rejected",
				reason: error
			}, requestUpdateLane());
		} finally {
			ReactDOMSharedInternals.p = previousPriority, null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
		}
	}
	function noop() {}
	function startHostTransition(formFiber, pendingState, action, formData) {
		if (5 !== formFiber.tag) throw Error(formatProdErrorMessage(476));
		startTransition(formFiber, ensureFormComponentIsStateful(formFiber).queue, pendingState, sharedNotPendingObject, null === action ? noop : function() {
			requestFormReset$1(formFiber);
			return action(formData);
		});
	}
	function ensureFormComponentIsStateful(formFiber) {
		var existingStateHook = formFiber.memoizedState;
		if (null !== existingStateHook) return existingStateHook;
		existingStateHook = {
			memoizedState: sharedNotPendingObject,
			baseState: sharedNotPendingObject,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: basicStateReducer,
				lastRenderedState: sharedNotPendingObject
			},
			next: null
		};
		var initialResetState = {};
		existingStateHook.next = {
			memoizedState: initialResetState,
			baseState: initialResetState,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: basicStateReducer,
				lastRenderedState: initialResetState
			},
			next: null
		};
		formFiber.memoizedState = existingStateHook;
		formFiber = formFiber.alternate;
		null !== formFiber && (formFiber.memoizedState = existingStateHook);
		return existingStateHook;
	}
	function requestFormReset$1(formFiber) {
		var stateHook = ensureFormComponentIsStateful(formFiber);
		null === stateHook.next && (stateHook = formFiber.alternate.memoizedState);
		dispatchSetStateInternal(formFiber, stateHook.next.queue, {}, requestUpdateLane());
	}
	function useHostTransitionStatus() {
		return readContext(HostTransitionContext);
	}
	function updateId() {
		return updateWorkInProgressHook().memoizedState;
	}
	function updateRefresh() {
		return updateWorkInProgressHook().memoizedState;
	}
	function refreshCache(fiber) {
		for (var provider = fiber.return; null !== provider;) {
			switch (provider.tag) {
				case 24:
				case 3:
					var lane = requestUpdateLane();
					fiber = createUpdate(lane);
					var root$73 = enqueueUpdate(provider, fiber, lane);
					null !== root$73 && (scheduleUpdateOnFiber(root$73, provider, lane), entangleTransitions(root$73, provider, lane));
					provider = { cache: createCache() };
					fiber.payload = provider;
					return;
			}
			provider = provider.return;
		}
	}
	function dispatchReducerAction(fiber, queue, action) {
		var lane = requestUpdateLane();
		action = {
			lane,
			revertLane: 0,
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		isRenderPhaseUpdate(fiber) ? enqueueRenderPhaseUpdate(queue, action) : (action = enqueueConcurrentHookUpdate(fiber, queue, action, lane), null !== action && (scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane)));
	}
	function dispatchSetState(fiber, queue, action) {
		dispatchSetStateInternal(fiber, queue, action, requestUpdateLane());
	}
	function dispatchSetStateInternal(fiber, queue, action, lane) {
		var update = {
			lane,
			revertLane: 0,
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (isRenderPhaseUpdate(fiber)) enqueueRenderPhaseUpdate(queue, update);
		else {
			var alternate = fiber.alternate;
			if (0 === fiber.lanes && (null === alternate || 0 === alternate.lanes) && (alternate = queue.lastRenderedReducer, null !== alternate)) try {
				var currentState = queue.lastRenderedState, eagerState = alternate(currentState, action);
				update.hasEagerState = !0;
				update.eagerState = eagerState;
				if (objectIs(eagerState, currentState)) return enqueueUpdate$1(fiber, queue, update, 0), null === workInProgressRoot && finishQueueingConcurrentUpdates(), !1;
			} catch (error) {}
			action = enqueueConcurrentHookUpdate(fiber, queue, update, lane);
			if (null !== action) return scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane), !0;
		}
		return !1;
	}
	function dispatchOptimisticSetState(fiber, throwIfDuringRender, queue, action) {
		action = {
			lane: 2,
			revertLane: requestTransitionLane(),
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (isRenderPhaseUpdate(fiber)) {
			if (throwIfDuringRender) throw Error(formatProdErrorMessage(479));
		} else throwIfDuringRender = enqueueConcurrentHookUpdate(fiber, queue, action, 2), null !== throwIfDuringRender && scheduleUpdateOnFiber(throwIfDuringRender, fiber, 2);
	}
	function isRenderPhaseUpdate(fiber) {
		var alternate = fiber.alternate;
		return fiber === currentlyRenderingFiber || null !== alternate && alternate === currentlyRenderingFiber;
	}
	function enqueueRenderPhaseUpdate(queue, update) {
		didScheduleRenderPhaseUpdateDuringThisPass = didScheduleRenderPhaseUpdate = !0;
		var pending = queue.pending;
		null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
		queue.pending = update;
	}
	function entangleTransitionUpdate(root, queue, lane) {
		if (0 !== (lane & 4194048)) {
			var queueLanes = queue.lanes;
			queueLanes &= root.pendingLanes;
			lane |= queueLanes;
			queue.lanes = lane;
			markRootEntangled(root, lane);
		}
	}
	var ContextOnlyDispatcher = {
		readContext,
		use,
		useCallback: throwInvalidHookError,
		useContext: throwInvalidHookError,
		useEffect: throwInvalidHookError,
		useImperativeHandle: throwInvalidHookError,
		useLayoutEffect: throwInvalidHookError,
		useInsertionEffect: throwInvalidHookError,
		useMemo: throwInvalidHookError,
		useReducer: throwInvalidHookError,
		useRef: throwInvalidHookError,
		useState: throwInvalidHookError,
		useDebugValue: throwInvalidHookError,
		useDeferredValue: throwInvalidHookError,
		useTransition: throwInvalidHookError,
		useSyncExternalStore: throwInvalidHookError,
		useId: throwInvalidHookError,
		useHostTransitionStatus: throwInvalidHookError,
		useFormState: throwInvalidHookError,
		useActionState: throwInvalidHookError,
		useOptimistic: throwInvalidHookError,
		useMemoCache: throwInvalidHookError,
		useCacheRefresh: throwInvalidHookError,
		useEffectEvent: throwInvalidHookError
	};
	var HooksDispatcherOnMount = {
		readContext,
		use,
		useCallback: function(callback, deps) {
			mountWorkInProgressHook().memoizedState = [callback, void 0 === deps ? null : deps];
			return callback;
		},
		useContext: readContext,
		useEffect: mountEffect,
		useImperativeHandle: function(ref, create, deps) {
			deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
			mountEffectImpl(4194308, 4, imperativeHandleEffect.bind(null, create, ref), deps);
		},
		useLayoutEffect: function(create, deps) {
			return mountEffectImpl(4194308, 4, create, deps);
		},
		useInsertionEffect: function(create, deps) {
			mountEffectImpl(4, 2, create, deps);
		},
		useMemo: function(nextCreate, deps) {
			var hook = mountWorkInProgressHook();
			deps = void 0 === deps ? null : deps;
			var nextValue = nextCreate();
			if (shouldDoubleInvokeUserFnsInHooksDEV) {
				setIsStrictModeForDevtools(!0);
				try {
					nextCreate();
				} finally {
					setIsStrictModeForDevtools(!1);
				}
			}
			hook.memoizedState = [nextValue, deps];
			return nextValue;
		},
		useReducer: function(reducer, initialArg, init) {
			var hook = mountWorkInProgressHook();
			if (void 0 !== init) {
				var initialState = init(initialArg);
				if (shouldDoubleInvokeUserFnsInHooksDEV) {
					setIsStrictModeForDevtools(!0);
					try {
						init(initialArg);
					} finally {
						setIsStrictModeForDevtools(!1);
					}
				}
			} else initialState = initialArg;
			hook.memoizedState = hook.baseState = initialState;
			reducer = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: reducer,
				lastRenderedState: initialState
			};
			hook.queue = reducer;
			reducer = reducer.dispatch = dispatchReducerAction.bind(null, currentlyRenderingFiber, reducer);
			return [hook.memoizedState, reducer];
		},
		useRef: function(initialValue) {
			var hook = mountWorkInProgressHook();
			initialValue = { current: initialValue };
			return hook.memoizedState = initialValue;
		},
		useState: function(initialState) {
			initialState = mountStateImpl(initialState);
			var queue = initialState.queue, dispatch = dispatchSetState.bind(null, currentlyRenderingFiber, queue);
			queue.dispatch = dispatch;
			return [initialState.memoizedState, dispatch];
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			return mountDeferredValueImpl(mountWorkInProgressHook(), value, initialValue);
		},
		useTransition: function() {
			var stateHook = mountStateImpl(!1);
			stateHook = startTransition.bind(null, currentlyRenderingFiber, stateHook.queue, !0, !1);
			mountWorkInProgressHook().memoizedState = stateHook;
			return [!1, stateHook];
		},
		useSyncExternalStore: function(subscribe, getSnapshot, getServerSnapshot) {
			var fiber = currentlyRenderingFiber, hook = mountWorkInProgressHook();
			if (isHydrating) {
				if (void 0 === getServerSnapshot) throw Error(formatProdErrorMessage(407));
				getServerSnapshot = getServerSnapshot();
			} else {
				getServerSnapshot = getSnapshot();
				if (null === workInProgressRoot) throw Error(formatProdErrorMessage(349));
				0 !== (workInProgressRootRenderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
			}
			hook.memoizedState = getServerSnapshot;
			var inst = {
				value: getServerSnapshot,
				getSnapshot
			};
			hook.queue = inst;
			mountEffect(subscribeToStore.bind(null, fiber, inst, subscribe), [subscribe]);
			fiber.flags |= 2048;
			pushSimpleEffect(9, { destroy: void 0 }, updateStoreInstance.bind(null, fiber, inst, getServerSnapshot, getSnapshot), null);
			return getServerSnapshot;
		},
		useId: function() {
			var hook = mountWorkInProgressHook(), identifierPrefix = workInProgressRoot.identifierPrefix;
			if (isHydrating) {
				var JSCompiler_inline_result = treeContextOverflow;
				var idWithLeadingBit = treeContextId;
				JSCompiler_inline_result = (idWithLeadingBit & ~(1 << 32 - clz32(idWithLeadingBit) - 1)).toString(32) + JSCompiler_inline_result;
				identifierPrefix = "_" + identifierPrefix + "R_" + JSCompiler_inline_result;
				JSCompiler_inline_result = localIdCounter++;
				0 < JSCompiler_inline_result && (identifierPrefix += "H" + JSCompiler_inline_result.toString(32));
				identifierPrefix += "_";
			} else JSCompiler_inline_result = globalClientIdCounter++, identifierPrefix = "_" + identifierPrefix + "r_" + JSCompiler_inline_result.toString(32) + "_";
			return hook.memoizedState = identifierPrefix;
		},
		useHostTransitionStatus,
		useFormState: mountActionState,
		useActionState: mountActionState,
		useOptimistic: function(passthrough) {
			var hook = mountWorkInProgressHook();
			hook.memoizedState = hook.baseState = passthrough;
			var queue = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: null,
				lastRenderedState: null
			};
			hook.queue = queue;
			hook = dispatchOptimisticSetState.bind(null, currentlyRenderingFiber, !0, queue);
			queue.dispatch = hook;
			return [passthrough, hook];
		},
		useMemoCache,
		useCacheRefresh: function() {
			return mountWorkInProgressHook().memoizedState = refreshCache.bind(null, currentlyRenderingFiber);
		},
		useEffectEvent: function(callback) {
			var hook = mountWorkInProgressHook(), ref = { impl: callback };
			hook.memoizedState = ref;
			return function() {
				if (0 !== (executionContext & 2)) throw Error(formatProdErrorMessage(440));
				return ref.impl.apply(void 0, arguments);
			};
		}
	};
	var HooksDispatcherOnUpdate = {
		readContext,
		use,
		useCallback: updateCallback,
		useContext: readContext,
		useEffect: updateEffect,
		useImperativeHandle: updateImperativeHandle,
		useInsertionEffect: updateInsertionEffect,
		useLayoutEffect: updateLayoutEffect,
		useMemo: updateMemo,
		useReducer: updateReducer,
		useRef: updateRef,
		useState: function() {
			return updateReducer(basicStateReducer);
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			return updateDeferredValueImpl(updateWorkInProgressHook(), currentHook.memoizedState, value, initialValue);
		},
		useTransition: function() {
			var booleanOrThenable = updateReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
			return ["boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable), start];
		},
		useSyncExternalStore: updateSyncExternalStore,
		useId: updateId,
		useHostTransitionStatus,
		useFormState: updateActionState,
		useActionState: updateActionState,
		useOptimistic: function(passthrough, reducer) {
			return updateOptimisticImpl(updateWorkInProgressHook(), currentHook, passthrough, reducer);
		},
		useMemoCache,
		useCacheRefresh: updateRefresh,
		useEffectEvent: updateEvent
	};
	var HooksDispatcherOnRerender = {
		readContext,
		use,
		useCallback: updateCallback,
		useContext: readContext,
		useEffect: updateEffect,
		useImperativeHandle: updateImperativeHandle,
		useInsertionEffect: updateInsertionEffect,
		useLayoutEffect: updateLayoutEffect,
		useMemo: updateMemo,
		useReducer: rerenderReducer,
		useRef: updateRef,
		useState: function() {
			return rerenderReducer(basicStateReducer);
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			var hook = updateWorkInProgressHook();
			return null === currentHook ? mountDeferredValueImpl(hook, value, initialValue) : updateDeferredValueImpl(hook, currentHook.memoizedState, value, initialValue);
		},
		useTransition: function() {
			var booleanOrThenable = rerenderReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
			return ["boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable), start];
		},
		useSyncExternalStore: updateSyncExternalStore,
		useId: updateId,
		useHostTransitionStatus,
		useFormState: rerenderActionState,
		useActionState: rerenderActionState,
		useOptimistic: function(passthrough, reducer) {
			var hook = updateWorkInProgressHook();
			if (null !== currentHook) return updateOptimisticImpl(hook, currentHook, passthrough, reducer);
			hook.baseState = passthrough;
			return [passthrough, hook.queue.dispatch];
		},
		useMemoCache,
		useCacheRefresh: updateRefresh,
		useEffectEvent: updateEvent
	};
	function applyDerivedStateFromProps(workInProgress, ctor, getDerivedStateFromProps, nextProps) {
		ctor = workInProgress.memoizedState;
		getDerivedStateFromProps = getDerivedStateFromProps(nextProps, ctor);
		getDerivedStateFromProps = null === getDerivedStateFromProps || void 0 === getDerivedStateFromProps ? ctor : assign({}, ctor, getDerivedStateFromProps);
		workInProgress.memoizedState = getDerivedStateFromProps;
		0 === workInProgress.lanes && (workInProgress.updateQueue.baseState = getDerivedStateFromProps);
	}
	var classComponentUpdater = {
		enqueueSetState: function(inst, payload, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.payload = payload;
			void 0 !== callback && null !== callback && (update.callback = callback);
			payload = enqueueUpdate(inst, update, lane);
			null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
		},
		enqueueReplaceState: function(inst, payload, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.tag = 1;
			update.payload = payload;
			void 0 !== callback && null !== callback && (update.callback = callback);
			payload = enqueueUpdate(inst, update, lane);
			null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
		},
		enqueueForceUpdate: function(inst, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.tag = 2;
			void 0 !== callback && null !== callback && (update.callback = callback);
			callback = enqueueUpdate(inst, update, lane);
			null !== callback && (scheduleUpdateOnFiber(callback, inst, lane), entangleTransitions(callback, inst, lane));
		}
	};
	function checkShouldComponentUpdate(workInProgress, ctor, oldProps, newProps, oldState, newState, nextContext) {
		workInProgress = workInProgress.stateNode;
		return "function" === typeof workInProgress.shouldComponentUpdate ? workInProgress.shouldComponentUpdate(newProps, newState, nextContext) : ctor.prototype && ctor.prototype.isPureReactComponent ? !shallowEqual(oldProps, newProps) || !shallowEqual(oldState, newState) : !0;
	}
	function callComponentWillReceiveProps(workInProgress, instance, newProps, nextContext) {
		workInProgress = instance.state;
		"function" === typeof instance.componentWillReceiveProps && instance.componentWillReceiveProps(newProps, nextContext);
		"function" === typeof instance.UNSAFE_componentWillReceiveProps && instance.UNSAFE_componentWillReceiveProps(newProps, nextContext);
		instance.state !== workInProgress && classComponentUpdater.enqueueReplaceState(instance, instance.state, null);
	}
	function resolveClassComponentProps(Component, baseProps) {
		var newProps = baseProps;
		if ("ref" in baseProps) {
			newProps = {};
			for (var propName in baseProps) "ref" !== propName && (newProps[propName] = baseProps[propName]);
		}
		if (Component = Component.defaultProps) {
			newProps === baseProps && (newProps = assign({}, newProps));
			for (var propName$77 in Component) void 0 === newProps[propName$77] && (newProps[propName$77] = Component[propName$77]);
		}
		return newProps;
	}
	function defaultOnUncaughtError(error) {
		reportGlobalError(error);
	}
	function defaultOnCaughtError(error) {
		console.error(error);
	}
	function defaultOnRecoverableError(error) {
		reportGlobalError(error);
	}
	function logUncaughtError(root, errorInfo) {
		try {
			(0, root.onUncaughtError)(errorInfo.value, { componentStack: errorInfo.stack });
		} catch (e$78) {
			setTimeout(function() {
				throw e$78;
			});
		}
	}
	function logCaughtError(root, boundary, errorInfo) {
		try {
			(0, root.onCaughtError)(errorInfo.value, {
				componentStack: errorInfo.stack,
				errorBoundary: 1 === boundary.tag ? boundary.stateNode : null
			});
		} catch (e$79) {
			setTimeout(function() {
				throw e$79;
			});
		}
	}
	function createRootErrorUpdate(root, errorInfo, lane) {
		lane = createUpdate(lane);
		lane.tag = 3;
		lane.payload = { element: null };
		lane.callback = function() {
			logUncaughtError(root, errorInfo);
		};
		return lane;
	}
	function createClassErrorUpdate(lane) {
		lane = createUpdate(lane);
		lane.tag = 3;
		return lane;
	}
	function initializeClassErrorUpdate(update, root, fiber, errorInfo) {
		var getDerivedStateFromError = fiber.type.getDerivedStateFromError;
		if ("function" === typeof getDerivedStateFromError) {
			var error = errorInfo.value;
			update.payload = function() {
				return getDerivedStateFromError(error);
			};
			update.callback = function() {
				logCaughtError(root, fiber, errorInfo);
			};
		}
		var inst = fiber.stateNode;
		null !== inst && "function" === typeof inst.componentDidCatch && (update.callback = function() {
			logCaughtError(root, fiber, errorInfo);
			"function" !== typeof getDerivedStateFromError && (null === legacyErrorBoundariesThatAlreadyFailed ? legacyErrorBoundariesThatAlreadyFailed = /* @__PURE__ */ new Set([this]) : legacyErrorBoundariesThatAlreadyFailed.add(this));
			var stack = errorInfo.stack;
			this.componentDidCatch(errorInfo.value, { componentStack: null !== stack ? stack : "" });
		});
	}
	function throwException(root, returnFiber, sourceFiber, value, rootRenderLanes) {
		sourceFiber.flags |= 32768;
		if (null !== value && "object" === typeof value && "function" === typeof value.then) {
			returnFiber = sourceFiber.alternate;
			null !== returnFiber && propagateParentContextChanges(returnFiber, sourceFiber, rootRenderLanes, !0);
			sourceFiber = suspenseHandlerStackCursor.current;
			if (null !== sourceFiber) {
				switch (sourceFiber.tag) {
					case 31:
					case 13:
					case 19: return null === shellBoundary ? renderDidSuspendDelayIfPossible() : null === sourceFiber.alternate && 0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 3), sourceFiber.flags &= -257, sourceFiber.flags |= 65536, sourceFiber.lanes = rootRenderLanes, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? sourceFiber.updateQueue = /* @__PURE__ */ new Set([value]) : returnFiber.add(value), attachPingListener(root, value, rootRenderLanes)), !1;
					case 22: return sourceFiber.flags |= 65536, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? (returnFiber = {
						transitions: null,
						markerInstances: null,
						retryQueue: /* @__PURE__ */ new Set([value])
					}, sourceFiber.updateQueue = returnFiber) : (sourceFiber = returnFiber.retryQueue, null === sourceFiber ? returnFiber.retryQueue = /* @__PURE__ */ new Set([value]) : sourceFiber.add(value)), attachPingListener(root, value, rootRenderLanes)), !1;
				}
				throw Error(formatProdErrorMessage(435, sourceFiber.tag));
			}
			attachPingListener(root, value, rootRenderLanes);
			renderDidSuspendDelayIfPossible();
			return !1;
		}
		if (isHydrating) return returnFiber = suspenseHandlerStackCursor.current, null !== returnFiber ? (0 === (returnFiber.flags & 65536) && (returnFiber.flags |= 256), returnFiber.flags |= 65536, returnFiber.lanes = rootRenderLanes, value !== HydrationMismatchException && (root = Error(formatProdErrorMessage(422), { cause: value }), queueHydrationError(createCapturedValueAtFiber(root, sourceFiber)))) : (value !== HydrationMismatchException && (returnFiber = Error(formatProdErrorMessage(423), { cause: value }), queueHydrationError(createCapturedValueAtFiber(returnFiber, sourceFiber))), root = root.current.alternate, root.flags |= 65536, rootRenderLanes &= -rootRenderLanes, root.lanes |= rootRenderLanes, value = createCapturedValueAtFiber(value, sourceFiber), rootRenderLanes = createRootErrorUpdate(root.stateNode, value, rootRenderLanes), enqueueCapturedUpdate(root, rootRenderLanes), 4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2)), !1;
		var wrapperError = Error(formatProdErrorMessage(520), { cause: value });
		wrapperError = createCapturedValueAtFiber(wrapperError, sourceFiber);
		null === workInProgressRootConcurrentErrors ? workInProgressRootConcurrentErrors = [wrapperError] : workInProgressRootConcurrentErrors.push(wrapperError);
		4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2);
		if (null === returnFiber) return !0;
		value = createCapturedValueAtFiber(value, sourceFiber);
		sourceFiber = returnFiber;
		do {
			switch (sourceFiber.tag) {
				case 3: return sourceFiber.flags |= 65536, root = rootRenderLanes & -rootRenderLanes, sourceFiber.lanes |= root, root = createRootErrorUpdate(sourceFiber.stateNode, value, root), enqueueCapturedUpdate(sourceFiber, root), !1;
				case 1:
					returnFiber = sourceFiber.type;
					wrapperError = sourceFiber.stateNode;
					if (0 === (sourceFiber.flags & 128) && ("function" === typeof returnFiber.getDerivedStateFromError || null !== wrapperError && "function" === typeof wrapperError.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(wrapperError)))) return sourceFiber.flags |= 65536, rootRenderLanes &= -rootRenderLanes, sourceFiber.lanes |= rootRenderLanes, rootRenderLanes = createClassErrorUpdate(rootRenderLanes), initializeClassErrorUpdate(rootRenderLanes, root, sourceFiber, value), enqueueCapturedUpdate(sourceFiber, rootRenderLanes), !1;
					break;
				case 22: if (null !== sourceFiber.memoizedState) return sourceFiber.flags |= 65536, !1;
			}
			sourceFiber = sourceFiber.return;
		} while (null !== sourceFiber);
		return !1;
	}
	var SelectiveHydrationException = Error(formatProdErrorMessage(461));
	var didReceiveUpdate = !1;
	function reconcileChildren(current, workInProgress, nextChildren, renderLanes) {
		workInProgress.child = null === current ? mountChildFibers(workInProgress, null, nextChildren, renderLanes) : reconcileChildFibers(workInProgress, current.child, nextChildren, renderLanes);
	}
	function updateForwardRef(current, workInProgress, Component, nextProps, renderLanes) {
		Component = Component.render;
		var ref = workInProgress.ref;
		if ("ref" in nextProps) {
			var propsWithoutRef = {};
			for (var key in nextProps) "ref" !== key && (propsWithoutRef[key] = nextProps[key]);
		} else propsWithoutRef = nextProps;
		prepareToReadContext(workInProgress);
		nextProps = renderWithHooks(current, workInProgress, Component, propsWithoutRef, ref, renderLanes);
		key = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && key && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, nextProps, renderLanes);
		return workInProgress.child;
	}
	function updateMemoComponent(current, workInProgress, Component, nextProps, renderLanes) {
		if (null === current) {
			var type = Component.type;
			if ("function" === typeof type && !shouldConstruct(type) && void 0 === type.defaultProps && null === Component.compare) return workInProgress.tag = 15, workInProgress.type = type, updateSimpleMemoComponent(current, workInProgress, type, nextProps, renderLanes);
			current = createFiberFromTypeAndProps(Component.type, null, nextProps, workInProgress, workInProgress.mode, renderLanes);
			current.ref = workInProgress.ref;
			current.return = workInProgress;
			return workInProgress.child = current;
		}
		type = current.child;
		if (!checkScheduledUpdateOrContext(current, renderLanes)) {
			var prevProps = type.memoizedProps;
			Component = Component.compare;
			Component = null !== Component ? Component : shallowEqual;
			if (Component(prevProps, nextProps) && current.ref === workInProgress.ref) return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		}
		workInProgress.flags |= 1;
		current = createWorkInProgress(type, nextProps);
		current.ref = workInProgress.ref;
		current.return = workInProgress;
		return workInProgress.child = current;
	}
	function updateSimpleMemoComponent(current, workInProgress, Component, nextProps, renderLanes) {
		if (null !== current) {
			var prevProps = current.memoizedProps;
			if (shallowEqual(prevProps, nextProps) && current.ref === workInProgress.ref) if (didReceiveUpdate = !1, workInProgress.pendingProps = nextProps = prevProps, checkScheduledUpdateOrContext(current, renderLanes)) 0 !== (current.flags & 131072) && (didReceiveUpdate = !0);
			else return workInProgress.lanes = current.lanes, bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		}
		return updateFunctionComponent(current, workInProgress, Component, nextProps, renderLanes);
	}
	function updateOffscreenComponent(current, workInProgress, renderLanes, nextProps) {
		var nextChildren = nextProps.children, prevState = null !== current ? current.memoizedState : null;
		null === current && null === workInProgress.stateNode && (workInProgress.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		});
		if ("hidden" === nextProps.mode) {
			if (0 !== (workInProgress.flags & 128)) {
				prevState = null !== prevState ? prevState.baseLanes | renderLanes : renderLanes;
				if (null !== current) {
					nextProps = workInProgress.child = current.child;
					for (nextChildren = 0; null !== nextProps;) nextChildren = nextChildren | nextProps.lanes | nextProps.childLanes, nextProps = nextProps.sibling;
					nextProps = nextChildren & ~prevState;
				} else nextProps = 0, workInProgress.child = null;
				return deferHiddenOffscreenComponent(current, workInProgress, prevState, renderLanes, nextProps);
			}
			if (0 !== (renderLanes & 536870912)) workInProgress.memoizedState = {
				baseLanes: 0,
				cachePool: null
			}, null !== current && pushTransition(workInProgress, null !== prevState ? prevState.cachePool : null), null !== prevState ? pushHiddenContext(workInProgress, prevState) : reuseHiddenContextOnStack(), pushOffscreenSuspenseHandler(workInProgress);
			else return nextProps = workInProgress.lanes = 536870912, deferHiddenOffscreenComponent(current, workInProgress, null !== prevState ? prevState.baseLanes | renderLanes : renderLanes, renderLanes, nextProps);
		} else null !== prevState ? (pushTransition(workInProgress, prevState.cachePool), pushHiddenContext(workInProgress, prevState), reuseSuspenseHandlerOnStack(), workInProgress.memoizedState = null) : (null !== current && pushTransition(workInProgress, null), reuseHiddenContextOnStack(), reuseSuspenseHandlerOnStack());
		reconcileChildren(current, workInProgress, nextChildren, renderLanes);
		return workInProgress.child;
	}
	function bailoutOffscreenComponent(current, workInProgress) {
		null !== current && 22 === current.tag || null !== workInProgress.stateNode || (workInProgress.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		});
		return workInProgress.sibling;
	}
	function deferHiddenOffscreenComponent(current, workInProgress, nextBaseLanes, renderLanes, remainingChildLanes) {
		var JSCompiler_inline_result = peekCacheFromPool();
		JSCompiler_inline_result = null === JSCompiler_inline_result ? null : {
			parent: CacheContext._currentValue,
			pool: JSCompiler_inline_result
		};
		workInProgress.memoizedState = {
			baseLanes: nextBaseLanes,
			cachePool: JSCompiler_inline_result
		};
		null !== current && pushTransition(workInProgress, null);
		reuseHiddenContextOnStack();
		pushOffscreenSuspenseHandler(workInProgress);
		null !== current && propagateParentContextChanges(current, workInProgress, renderLanes, !0);
		workInProgress.childLanes = remainingChildLanes;
		return null;
	}
	function mountActivityChildren(workInProgress, nextProps) {
		nextProps = mountWorkInProgressOffscreenFiber({
			mode: nextProps.mode,
			children: nextProps.children
		}, workInProgress.mode);
		nextProps.ref = workInProgress.ref;
		workInProgress.child = nextProps;
		nextProps.return = workInProgress;
		return nextProps;
	}
	function retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes) {
		reconcileChildFibers(workInProgress, current.child, null, renderLanes);
		current = mountActivityChildren(workInProgress, workInProgress.pendingProps);
		current.flags |= 2;
		popSuspenseHandler(workInProgress);
		workInProgress.memoizedState = null;
		return current;
	}
	function updateActivityComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, didSuspend = 0 !== (workInProgress.flags & 128);
		workInProgress.flags &= -129;
		if (null === current) {
			if (isHydrating) {
				if ("hidden" === nextProps.mode) return current = mountActivityChildren(workInProgress, nextProps), workInProgress.lanes = 536870912, current.memoizedState = {
					baseLanes: 0,
					cachePool: null
				}, bailoutOffscreenComponent(null, current);
				pushDehydratedActivitySuspenseHandler(workInProgress);
				(current = nextHydratableInstance) ? (current = canHydrateHydrationBoundary(current, rootOrSingletonContext), current = null !== current && "&" === current.data ? current : null, null !== current && (workInProgress.memoizedState = {
					dehydrated: current,
					treeContext: null !== treeContextProvider ? {
						id: treeContextId,
						overflow: treeContextOverflow
					} : null,
					retryLane: 536870912,
					hydrationErrors: null
				}, renderLanes = createFiberFromDehydratedFragment(current), renderLanes.return = workInProgress, workInProgress.child = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null)) : current = null;
				if (null === current) throw throwOnHydrationMismatch(workInProgress);
				workInProgress.lanes = 536870912;
				return null;
			}
			return mountActivityChildren(workInProgress, nextProps);
		}
		var prevState = current.memoizedState;
		if (null !== prevState) {
			var dehydrated = prevState.dehydrated;
			pushDehydratedActivitySuspenseHandler(workInProgress);
			if (didSuspend) if (workInProgress.flags & 256) workInProgress.flags &= -257, workInProgress = retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
			else if (null !== workInProgress.memoizedState) workInProgress.child = current.child, workInProgress.flags |= 128, workInProgress = null;
			else throw Error(formatProdErrorMessage(558));
			else if (didReceiveUpdate || propagateParentContextChanges(current, workInProgress, renderLanes, !1), didSuspend = 0 !== (renderLanes & current.childLanes), didReceiveUpdate || didSuspend) {
				if (null === currentTreeHiddenStackCursor.current) {
					nextProps = workInProgressRoot;
					if (null !== nextProps && (dehydrated = getBumpedLaneForHydration(nextProps, renderLanes), 0 !== dehydrated && dehydrated !== prevState.retryLane)) throw prevState.retryLane = dehydrated, enqueueConcurrentRenderForLane(current, dehydrated), scheduleUpdateOnFiber(nextProps, current, dehydrated), SelectiveHydrationException;
					renderDidSuspendDelayIfPossible();
				}
				workInProgress = retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
			} else current = prevState.treeContext, nextHydratableInstance = getNextHydratable(dehydrated.nextSibling), hydrationParentFiber = workInProgress, isHydrating = !0, hydrationErrors = null, rootOrSingletonContext = !1, null !== current && restoreSuspendedTreeContext(workInProgress, current), workInProgress = mountActivityChildren(workInProgress, nextProps), workInProgress.flags |= 0x8001000;
			return workInProgress;
		}
		current = createWorkInProgress(current.child, {
			mode: nextProps.mode,
			children: nextProps.children
		});
		current.ref = workInProgress.ref;
		workInProgress.child = current;
		current.return = workInProgress;
		return current;
	}
	function markRef(current, workInProgress) {
		var ref = workInProgress.ref;
		if (null === ref) null !== current && null !== current.ref && (workInProgress.flags |= 4194816);
		else {
			if ("function" !== typeof ref && "object" !== typeof ref) throw Error(formatProdErrorMessage(284));
			if (null === current || current.ref !== ref) workInProgress.flags |= 4194816;
		}
	}
	function updateFunctionComponent(current, workInProgress, Component, nextProps, renderLanes) {
		prepareToReadContext(workInProgress);
		Component = renderWithHooks(current, workInProgress, Component, nextProps, void 0, renderLanes);
		nextProps = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && nextProps && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, Component, renderLanes);
		return workInProgress.child;
	}
	function replayFunctionComponent(current, workInProgress, nextProps, Component, secondArg, renderLanes) {
		prepareToReadContext(workInProgress);
		workInProgress.updateQueue = null;
		nextProps = renderWithHooksAgain(workInProgress, Component, nextProps, secondArg);
		finishRenderingHooks(current);
		Component = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && Component && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, nextProps, renderLanes);
		return workInProgress.child;
	}
	function updateClassComponent(current, workInProgress, Component, nextProps, renderLanes) {
		prepareToReadContext(workInProgress);
		if (null === workInProgress.stateNode) {
			var context = emptyContextObject, contextType = Component.contextType;
			"object" === typeof contextType && null !== contextType && (context = readContext(contextType));
			context = new Component(nextProps, context);
			workInProgress.memoizedState = null !== context.state && void 0 !== context.state ? context.state : null;
			context.updater = classComponentUpdater;
			workInProgress.stateNode = context;
			context._reactInternals = workInProgress;
			context = workInProgress.stateNode;
			context.props = nextProps;
			context.state = workInProgress.memoizedState;
			context.refs = {};
			initializeUpdateQueue(workInProgress);
			contextType = Component.contextType;
			context.context = "object" === typeof contextType && null !== contextType ? readContext(contextType) : emptyContextObject;
			context.state = workInProgress.memoizedState;
			contextType = Component.getDerivedStateFromProps;
			"function" === typeof contextType && (applyDerivedStateFromProps(workInProgress, Component, contextType, nextProps), context.state = workInProgress.memoizedState);
			"function" === typeof Component.getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || (contextType = context.state, "function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount(), contextType !== context.state && classComponentUpdater.enqueueReplaceState(context, context.state, null), processUpdateQueue(workInProgress, nextProps, context, renderLanes), suspendIfUpdateReadFromEntangledAsyncAction(), context.state = workInProgress.memoizedState);
			"function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308);
			nextProps = !0;
		} else if (null === current) {
			context = workInProgress.stateNode;
			var unresolvedOldProps = workInProgress.memoizedProps, oldProps = resolveClassComponentProps(Component, unresolvedOldProps);
			context.props = oldProps;
			var oldContext = context.context, contextType$jscomp$0 = Component.contextType;
			contextType = emptyContextObject;
			"object" === typeof contextType$jscomp$0 && null !== contextType$jscomp$0 && (contextType = readContext(contextType$jscomp$0));
			var getDerivedStateFromProps = Component.getDerivedStateFromProps;
			contextType$jscomp$0 = "function" === typeof getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate;
			unresolvedOldProps = workInProgress.pendingProps !== unresolvedOldProps;
			contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (unresolvedOldProps || oldContext !== contextType) && callComponentWillReceiveProps(workInProgress, context, nextProps, contextType);
			hasForceUpdate = !1;
			var oldState = workInProgress.memoizedState;
			context.state = oldState;
			processUpdateQueue(workInProgress, nextProps, context, renderLanes);
			suspendIfUpdateReadFromEntangledAsyncAction();
			oldContext = workInProgress.memoizedState;
			unresolvedOldProps || oldState !== oldContext || hasForceUpdate ? ("function" === typeof getDerivedStateFromProps && (applyDerivedStateFromProps(workInProgress, Component, getDerivedStateFromProps, nextProps), oldContext = workInProgress.memoizedState), (oldProps = hasForceUpdate || checkShouldComponentUpdate(workInProgress, Component, oldProps, nextProps, oldState, oldContext, contextType)) ? (contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || ("function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount()), "function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308)) : ("function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308), workInProgress.memoizedProps = nextProps, workInProgress.memoizedState = oldContext), context.props = nextProps, context.state = oldContext, context.context = contextType, nextProps = oldProps) : ("function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308), nextProps = !1);
		} else {
			context = workInProgress.stateNode;
			cloneUpdateQueue(current, workInProgress);
			contextType = workInProgress.memoizedProps;
			contextType$jscomp$0 = resolveClassComponentProps(Component, contextType);
			context.props = contextType$jscomp$0;
			getDerivedStateFromProps = workInProgress.pendingProps;
			oldState = context.context;
			oldContext = Component.contextType;
			oldProps = emptyContextObject;
			"object" === typeof oldContext && null !== oldContext && (oldProps = readContext(oldContext));
			unresolvedOldProps = Component.getDerivedStateFromProps;
			(oldContext = "function" === typeof unresolvedOldProps || "function" === typeof context.getSnapshotBeforeUpdate) || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (contextType !== getDerivedStateFromProps || oldState !== oldProps) && callComponentWillReceiveProps(workInProgress, context, nextProps, oldProps);
			hasForceUpdate = !1;
			oldState = workInProgress.memoizedState;
			context.state = oldState;
			processUpdateQueue(workInProgress, nextProps, context, renderLanes);
			suspendIfUpdateReadFromEntangledAsyncAction();
			var newState = workInProgress.memoizedState;
			contextType !== getDerivedStateFromProps || oldState !== newState || hasForceUpdate || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies) ? ("function" === typeof unresolvedOldProps && (applyDerivedStateFromProps(workInProgress, Component, unresolvedOldProps, nextProps), newState = workInProgress.memoizedState), (contextType$jscomp$0 = hasForceUpdate || checkShouldComponentUpdate(workInProgress, Component, contextType$jscomp$0, nextProps, oldState, newState, oldProps) || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies)) ? (oldContext || "function" !== typeof context.UNSAFE_componentWillUpdate && "function" !== typeof context.componentWillUpdate || ("function" === typeof context.componentWillUpdate && context.componentWillUpdate(nextProps, newState, oldProps), "function" === typeof context.UNSAFE_componentWillUpdate && context.UNSAFE_componentWillUpdate(nextProps, newState, oldProps)), "function" === typeof context.componentDidUpdate && (workInProgress.flags |= 4), "function" === typeof context.getSnapshotBeforeUpdate && (workInProgress.flags |= 1024)) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 1024), workInProgress.memoizedProps = nextProps, workInProgress.memoizedState = newState), context.props = nextProps, context.state = newState, context.context = oldProps, nextProps = contextType$jscomp$0) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 1024), nextProps = !1);
		}
		context = nextProps;
		markRef(current, workInProgress);
		nextProps = 0 !== (workInProgress.flags & 128);
		context || nextProps ? (context = workInProgress.stateNode, Component = nextProps && "function" !== typeof Component.getDerivedStateFromError ? null : context.render(), workInProgress.flags |= 1, null !== current && nextProps ? (workInProgress.child = reconcileChildFibers(workInProgress, current.child, null, renderLanes), workInProgress.child = reconcileChildFibers(workInProgress, null, Component, renderLanes)) : reconcileChildren(current, workInProgress, Component, renderLanes), workInProgress.memoizedState = context.state, current = workInProgress.child) : current = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		return current;
	}
	function mountHostRootWithoutHydrating(current, workInProgress, nextChildren, renderLanes) {
		resetHydrationState();
		workInProgress.flags |= 256;
		reconcileChildren(current, workInProgress, nextChildren, renderLanes);
		return workInProgress.child;
	}
	var SUSPENDED_MARKER = {
		dehydrated: null,
		treeContext: null,
		retryLane: 0,
		hydrationErrors: null
	};
	function mountSuspenseOffscreenState(renderLanes) {
		return {
			baseLanes: renderLanes,
			cachePool: getSuspendedCache()
		};
	}
	function getRemainingWorkInPrimaryTree(current, primaryTreeDidDefer, renderLanes) {
		current = null !== current ? current.childLanes & ~renderLanes : 0;
		primaryTreeDidDefer && (current |= workInProgressDeferredLane);
		return current;
	}
	function updateSuspenseComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, showFallback = !1, didSuspend = 0 !== (workInProgress.flags & 128), JSCompiler_temp;
		(JSCompiler_temp = didSuspend) || (JSCompiler_temp = null !== current && null === current.memoizedState ? !1 : 0 !== (suspenseStackCursor.current & 2));
		JSCompiler_temp && (showFallback = !0, workInProgress.flags &= -129);
		JSCompiler_temp = 0 !== (workInProgress.flags & 32);
		workInProgress.flags &= -33;
		if (null === current) {
			if (isHydrating) {
				showFallback ? pushPrimaryTreeSuspenseHandler(workInProgress) : reuseSuspenseHandlerOnStack();
				(current = nextHydratableInstance) ? (current = canHydrateHydrationBoundary(current, rootOrSingletonContext), current = null !== current && "&" !== current.data ? current : null, null !== current && (workInProgress.memoizedState = {
					dehydrated: current,
					treeContext: null !== treeContextProvider ? {
						id: treeContextId,
						overflow: treeContextOverflow
					} : null,
					retryLane: 536870912,
					hydrationErrors: null
				}, renderLanes = createFiberFromDehydratedFragment(current), renderLanes.return = workInProgress, workInProgress.child = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null)) : current = null;
				if (null === current) throw throwOnHydrationMismatch(workInProgress);
				isSuspenseInstanceFallback(current) ? workInProgress.lanes = 32 : workInProgress.lanes = 536870912;
				return null;
			}
			didSuspend = nextProps.children;
			nextProps = nextProps.fallback;
			if (showFallback) return reuseSuspenseHandlerOnStack(), showFallback = workInProgress.mode, didSuspend = mountWorkInProgressOffscreenFiber({
				mode: "hidden",
				children: didSuspend
			}, showFallback), nextProps = createFiberFromFragment(nextProps, showFallback, renderLanes, null), didSuspend.return = workInProgress, nextProps.return = workInProgress, didSuspend.sibling = nextProps, workInProgress.child = didSuspend, nextProps = workInProgress.child, nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes), nextProps.childLanes = getRemainingWorkInPrimaryTree(current, JSCompiler_temp, renderLanes), workInProgress.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(null, nextProps);
			pushPrimaryTreeSuspenseHandler(workInProgress);
			return mountSuspensePrimaryChildren(workInProgress, didSuspend);
		}
		var prevState = current.memoizedState;
		if (null !== prevState) {
			var dehydrated$96 = prevState.dehydrated;
			if (null !== dehydrated$96) return updateDehydratedSuspenseComponent(current, workInProgress, didSuspend, JSCompiler_temp, nextProps, dehydrated$96, prevState, renderLanes);
		}
		if (showFallback) return reuseSuspenseHandlerOnStack(), showFallback = nextProps.fallback, didSuspend = workInProgress.mode, prevState = current.child, dehydrated$96 = prevState.sibling, nextProps = createWorkInProgress(prevState, {
			mode: "hidden",
			children: nextProps.children
		}), nextProps.subtreeFlags = prevState.subtreeFlags & 0x47f00000, null !== dehydrated$96 ? showFallback = createWorkInProgress(dehydrated$96, showFallback) : (showFallback = createFiberFromFragment(showFallback, didSuspend, renderLanes, null), showFallback.flags |= 2), showFallback.return = workInProgress, nextProps.return = workInProgress, nextProps.sibling = showFallback, workInProgress.child = nextProps, bailoutOffscreenComponent(null, nextProps), nextProps = workInProgress.child, showFallback = current.child.memoizedState, null === showFallback ? showFallback = mountSuspenseOffscreenState(renderLanes) : (didSuspend = showFallback.cachePool, null !== didSuspend ? (prevState = CacheContext._currentValue, didSuspend = didSuspend.parent !== prevState ? {
			parent: prevState,
			pool: prevState
		} : didSuspend) : didSuspend = getSuspendedCache(), showFallback = {
			baseLanes: showFallback.baseLanes | renderLanes,
			cachePool: didSuspend
		}), nextProps.memoizedState = showFallback, nextProps.childLanes = getRemainingWorkInPrimaryTree(current, JSCompiler_temp, renderLanes), workInProgress.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(current.child, nextProps);
		pushPrimaryTreeSuspenseHandler(workInProgress);
		renderLanes = current.child;
		current = renderLanes.sibling;
		renderLanes = createWorkInProgress(renderLanes, {
			mode: "visible",
			children: nextProps.children
		});
		renderLanes.return = workInProgress;
		renderLanes.sibling = null;
		null !== current && (JSCompiler_temp = workInProgress.deletions, null === JSCompiler_temp ? (workInProgress.deletions = [current], workInProgress.flags |= 16) : JSCompiler_temp.push(current));
		workInProgress.child = renderLanes;
		workInProgress.memoizedState = null;
		return renderLanes;
	}
	function mountSuspensePrimaryChildren(workInProgress, primaryChildren) {
		primaryChildren = mountWorkInProgressOffscreenFiber({
			mode: "visible",
			children: primaryChildren
		}, workInProgress.mode);
		primaryChildren.return = workInProgress;
		return workInProgress.child = primaryChildren;
	}
	function mountWorkInProgressOffscreenFiber(offscreenProps, mode) {
		offscreenProps = createFiberImplClass(22, offscreenProps, null, mode);
		offscreenProps.lanes = 0;
		return offscreenProps;
	}
	function retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes) {
		reconcileChildFibers(workInProgress, current.child, null, renderLanes);
		current = mountSuspensePrimaryChildren(workInProgress, workInProgress.pendingProps.children);
		current.flags |= 2;
		workInProgress.memoizedState = null;
		return current;
	}
	function updateDehydratedSuspenseComponent(current, workInProgress, didSuspend, didPrimaryChildrenDefer, nextProps, suspenseInstance, suspenseState, renderLanes) {
		if (didSuspend) {
			if (workInProgress.flags & 256) return pushPrimaryTreeSuspenseHandler(workInProgress), workInProgress.flags &= -257, retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
			if (null !== workInProgress.memoizedState) return reuseSuspenseHandlerOnStack(), workInProgress.child = current.child, workInProgress.flags |= 128, null;
			reuseSuspenseHandlerOnStack();
			suspenseInstance = nextProps.fallback;
			suspenseState = workInProgress.mode;
			nextProps = mountWorkInProgressOffscreenFiber({
				mode: "visible",
				children: nextProps.children
			}, suspenseState);
			suspenseInstance = createFiberFromFragment(suspenseInstance, suspenseState, renderLanes, null);
			suspenseInstance.flags |= 2;
			nextProps.return = workInProgress;
			suspenseInstance.return = workInProgress;
			nextProps.sibling = suspenseInstance;
			workInProgress.child = nextProps;
			reconcileChildFibers(workInProgress, current.child, null, renderLanes);
			nextProps = workInProgress.child;
			nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes);
			nextProps.childLanes = getRemainingWorkInPrimaryTree(current, didPrimaryChildrenDefer, renderLanes);
			workInProgress.memoizedState = SUSPENDED_MARKER;
			return bailoutOffscreenComponent(null, nextProps);
		}
		pushPrimaryTreeSuspenseHandler(workInProgress);
		if (isSuspenseInstanceFallback(suspenseInstance)) {
			didPrimaryChildrenDefer = suspenseInstance.nextSibling && suspenseInstance.nextSibling.dataset;
			if (didPrimaryChildrenDefer) var digest = didPrimaryChildrenDefer.dgst;
			didPrimaryChildrenDefer = digest;
			"" !== didPrimaryChildrenDefer && (nextProps = Error(formatProdErrorMessage(419)), nextProps.stack = "", nextProps.digest = didPrimaryChildrenDefer, queueHydrationError({
				value: nextProps,
				source: null,
				stack: null
			}));
			return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
		}
		didReceiveUpdate || propagateParentContextChanges(current, workInProgress, renderLanes, !1);
		didPrimaryChildrenDefer = 0 !== (renderLanes & current.childLanes);
		if (didReceiveUpdate || didPrimaryChildrenDefer) {
			if (null !== currentTreeHiddenStackCursor.current) return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
			didPrimaryChildrenDefer = workInProgressRoot;
			if (null !== didPrimaryChildrenDefer && (nextProps = getBumpedLaneForHydration(didPrimaryChildrenDefer, renderLanes), 0 !== nextProps && nextProps !== suspenseState.retryLane)) throw suspenseState.retryLane = nextProps, enqueueConcurrentRenderForLane(current, nextProps), scheduleUpdateOnFiber(didPrimaryChildrenDefer, current, nextProps), SelectiveHydrationException;
			isSuspenseInstancePending(suspenseInstance) || renderDidSuspendDelayIfPossible();
			return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
		}
		if (isSuspenseInstancePending(suspenseInstance)) return workInProgress.flags |= 192, workInProgress.child = current.child, null;
		current = suspenseState.treeContext;
		nextHydratableInstance = getNextHydratable(suspenseInstance.nextSibling);
		hydrationParentFiber = workInProgress;
		isHydrating = !0;
		hydrationErrors = null;
		rootOrSingletonContext = !1;
		null !== current && restoreSuspendedTreeContext(workInProgress, current);
		workInProgress = mountSuspensePrimaryChildren(workInProgress, nextProps.children);
		workInProgress.flags |= 0x8001000;
		return workInProgress;
	}
	function scheduleSuspenseWorkOnFiber(fiber, renderLanes, propagationRoot) {
		fiber.lanes |= renderLanes;
		var alternate = fiber.alternate;
		null !== alternate && (alternate.lanes |= renderLanes);
		scheduleContextWorkOnParentPath(fiber.return, renderLanes, propagationRoot);
	}
	function findLastContentRow(firstChild) {
		for (var lastContentRow = null; null !== firstChild;) {
			var currentRow = firstChild.alternate;
			null !== currentRow && null === findFirstSuspended(currentRow) && (lastContentRow = firstChild);
			firstChild = firstChild.sibling;
		}
		return lastContentRow;
	}
	function initSuspenseListRenderState(workInProgress, isBackwards, tail, lastContentRow, tailMode, treeForkCount) {
		var renderState = workInProgress.memoizedState;
		null === renderState ? workInProgress.memoizedState = {
			isBackwards,
			rendering: null,
			renderingStartTime: 0,
			last: lastContentRow,
			tail,
			tailMode,
			treeForkCount
		} : (renderState.isBackwards = isBackwards, renderState.rendering = null, renderState.renderingStartTime = 0, renderState.last = lastContentRow, renderState.tail = tail, renderState.tailMode = tailMode, renderState.treeForkCount = treeForkCount);
	}
	function reverseChildren(fiber) {
		var row = fiber.child;
		for (fiber.child = null; null !== row;) {
			var nextRow = row.sibling;
			row.sibling = fiber.child;
			fiber.child = row;
			row = nextRow;
		}
	}
	function updateSuspenseListComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, revealOrder = nextProps.revealOrder, tailMode = nextProps.tail;
		nextProps = nextProps.children;
		var suspenseContext = suspenseStackCursor.current;
		if (workInProgress.flags & 128) return pushSuspenseListContext(workInProgress, suspenseContext), null;
		var shouldForceFallback = 0 !== (suspenseContext & 2);
		shouldForceFallback ? (suspenseContext = suspenseContext & 1 | 2, workInProgress.flags |= 128) : suspenseContext &= 1;
		pushSuspenseListContext(workInProgress, suspenseContext);
		"backwards" === revealOrder && null !== current ? (reverseChildren(current), reconcileChildren(current, workInProgress, nextProps, renderLanes), reverseChildren(current)) : reconcileChildren(current, workInProgress, nextProps, renderLanes);
		nextProps = isHydrating ? treeForkCount : 0;
		if (!shouldForceFallback && null !== current && 0 !== (current.flags & 128)) a: for (current = workInProgress.child; null !== current;) {
			if (13 === current.tag) null !== current.memoizedState && scheduleSuspenseWorkOnFiber(current, renderLanes, workInProgress);
			else if (19 === current.tag) scheduleSuspenseWorkOnFiber(current, renderLanes, workInProgress);
			else if (null !== current.child) {
				current.child.return = current;
				current = current.child;
				continue;
			}
			if (current === workInProgress) break a;
			for (; null === current.sibling;) {
				if (null === current.return || current.return === workInProgress) break a;
				current = current.return;
			}
			current.sibling.return = current.return;
			current = current.sibling;
		}
		switch (revealOrder) {
			case "backwards":
				renderLanes = findLastContentRow(workInProgress.child);
				null === renderLanes ? (revealOrder = workInProgress.child, workInProgress.child = null) : (revealOrder = renderLanes.sibling, renderLanes.sibling = null, reverseChildren(workInProgress));
				initSuspenseListRenderState(workInProgress, !0, revealOrder, null, tailMode, nextProps);
				break;
			case "unstable_legacy-backwards":
				renderLanes = null;
				revealOrder = workInProgress.child;
				for (workInProgress.child = null; null !== revealOrder;) {
					current = revealOrder.alternate;
					if (null !== current && null === findFirstSuspended(current)) {
						workInProgress.child = revealOrder;
						break;
					}
					current = revealOrder.sibling;
					revealOrder.sibling = renderLanes;
					renderLanes = revealOrder;
					revealOrder = current;
				}
				initSuspenseListRenderState(workInProgress, !0, renderLanes, null, tailMode, nextProps);
				break;
			case "together":
				initSuspenseListRenderState(workInProgress, !1, null, null, void 0, nextProps);
				break;
			case "independent":
				workInProgress.memoizedState = null;
				break;
			default: renderLanes = findLastContentRow(workInProgress.child), null === renderLanes ? (revealOrder = workInProgress.child, workInProgress.child = null) : (revealOrder = renderLanes.sibling, renderLanes.sibling = null), initSuspenseListRenderState(workInProgress, !1, revealOrder, renderLanes, tailMode, nextProps);
		}
		return workInProgress.child;
	}
	function updateContextProvider(current, workInProgress, renderLanes) {
		var newProps = workInProgress.pendingProps;
		pushProvider(workInProgress, workInProgress.type, newProps.value);
		reconcileChildren(current, workInProgress, newProps.children, renderLanes);
		return workInProgress.child;
	}
	function bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes) {
		null !== current && (workInProgress.dependencies = current.dependencies);
		workInProgressRootSkippedLanes |= workInProgress.lanes;
		if (0 === (renderLanes & workInProgress.childLanes)) if (null !== current) {
			if (propagateParentContextChanges(current, workInProgress, renderLanes, !1), 0 === (renderLanes & workInProgress.childLanes)) return null;
		} else return null;
		if (null !== current && workInProgress.child !== current.child) throw Error(formatProdErrorMessage(153));
		if (null !== workInProgress.child) {
			current = workInProgress.child;
			renderLanes = createWorkInProgress(current, current.pendingProps);
			workInProgress.child = renderLanes;
			for (renderLanes.return = workInProgress; null !== current.sibling;) current = current.sibling, renderLanes = renderLanes.sibling = createWorkInProgress(current, current.pendingProps), renderLanes.return = workInProgress;
			renderLanes.sibling = null;
		}
		return workInProgress.child;
	}
	function checkScheduledUpdateOrContext(current, renderLanes) {
		if (0 !== (current.lanes & renderLanes)) return !0;
		current = current.dependencies;
		return null !== current && checkIfContextChanged(current) ? !0 : !1;
	}
	function attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes) {
		switch (workInProgress.tag) {
			case 3:
				pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
				pushProvider(workInProgress, CacheContext, current.memoizedState.cache);
				resetHydrationState();
				break;
			case 27:
			case 5:
				pushHostContext(workInProgress);
				break;
			case 4:
				pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
				break;
			case 10:
				pushProvider(workInProgress, workInProgress.type, workInProgress.memoizedProps.value);
				break;
			case 31:
				if (null !== workInProgress.memoizedState) return workInProgress.flags |= 128, pushDehydratedActivitySuspenseHandler(workInProgress), null;
				break;
			case 13:
				var state$108 = workInProgress.memoizedState;
				if (null !== state$108) {
					if (null !== state$108.dehydrated) return pushPrimaryTreeSuspenseHandler(workInProgress), workInProgress.flags |= 128, null;
					state$108 = propagateParentContextChanges(current, workInProgress, renderLanes, !1);
					var primaryChildLanes = workInProgress.child.childLanes;
					if (state$108 || 0 !== (renderLanes & primaryChildLanes)) return updateSuspenseComponent(current, workInProgress, renderLanes);
					pushPrimaryTreeSuspenseHandler(workInProgress);
					current = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
					return null !== current ? current.sibling : null;
				}
				pushPrimaryTreeSuspenseHandler(workInProgress);
				break;
			case 19:
				if (workInProgress.flags & 128) return updateSuspenseListComponent(current, workInProgress, renderLanes);
				primaryChildLanes = 0 !== (current.flags & 128);
				state$108 = 0 !== (renderLanes & workInProgress.childLanes);
				state$108 || (propagateParentContextChanges(current, workInProgress, renderLanes, !1), state$108 = 0 !== (renderLanes & workInProgress.childLanes));
				if (primaryChildLanes) {
					if (state$108) return updateSuspenseListComponent(current, workInProgress, renderLanes);
					workInProgress.flags |= 128;
				}
				primaryChildLanes = workInProgress.memoizedState;
				null !== primaryChildLanes && (primaryChildLanes.rendering = null, primaryChildLanes.tail = null, primaryChildLanes.lastEffect = null);
				pushSuspenseListContext(workInProgress, suspenseStackCursor.current);
				if (state$108) break;
				else return null;
			case 22: return workInProgress.lanes = 0, updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
			case 24: pushProvider(workInProgress, CacheContext, current.memoizedState.cache);
		}
		return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
	}
	function beginWork(current, workInProgress, renderLanes) {
		if (null !== current) if (current.memoizedProps !== workInProgress.pendingProps) didReceiveUpdate = !0;
		else {
			if (!checkScheduledUpdateOrContext(current, renderLanes) && 0 === (workInProgress.flags & 128)) return didReceiveUpdate = !1, attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes);
			didReceiveUpdate = 0 !== (current.flags & 131072) ? !0 : !1;
		}
		else didReceiveUpdate = !1, isHydrating && 0 !== (workInProgress.flags & 1048576) && pushTreeId(workInProgress, treeForkCount, workInProgress.index);
		workInProgress.lanes = 0;
		switch (workInProgress.tag) {
			case 16:
				a: {
					var props = workInProgress.pendingProps;
					current = resolveLazy(workInProgress.elementType);
					workInProgress.type = current;
					if ("function" === typeof current) shouldConstruct(current) ? (props = resolveClassComponentProps(current, props), workInProgress.tag = 1, workInProgress = updateClassComponent(null, workInProgress, current, props, renderLanes)) : (workInProgress.tag = 0, workInProgress = updateFunctionComponent(null, workInProgress, current, props, renderLanes));
					else {
						if (void 0 !== current && null !== current) {
							var $$typeof = current.$$typeof;
							if ($$typeof === REACT_FORWARD_REF_TYPE) {
								workInProgress.tag = 11;
								workInProgress = updateForwardRef(null, workInProgress, current, props, renderLanes);
								break a;
							} else if ($$typeof === REACT_MEMO_TYPE) {
								workInProgress.tag = 14;
								workInProgress = updateMemoComponent(null, workInProgress, current, props, renderLanes);
								break a;
							} else if ($$typeof === REACT_CONTEXT_TYPE) {
								workInProgress.tag = 10;
								workInProgress.type = current;
								workInProgress = updateContextProvider(null, workInProgress, renderLanes);
								break a;
							}
						}
						workInProgress = getComponentNameFromType(current) || current;
						throw Error(formatProdErrorMessage(306, workInProgress, ""));
					}
				}
				return workInProgress;
			case 0: return updateFunctionComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 1: return props = workInProgress.type, $$typeof = resolveClassComponentProps(props, workInProgress.pendingProps), updateClassComponent(current, workInProgress, props, $$typeof, renderLanes);
			case 3:
				a: {
					pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
					if (null === current) throw Error(formatProdErrorMessage(387));
					props = workInProgress.pendingProps;
					var prevState = workInProgress.memoizedState;
					$$typeof = prevState.element;
					cloneUpdateQueue(current, workInProgress);
					processUpdateQueue(workInProgress, props, null, renderLanes);
					var nextState = workInProgress.memoizedState;
					props = nextState.cache;
					pushProvider(workInProgress, CacheContext, props);
					props !== prevState.cache && propagateContextChanges(workInProgress, [CacheContext], renderLanes, !0);
					suspendIfUpdateReadFromEntangledAsyncAction();
					props = nextState.element;
					if (prevState.isDehydrated) if (prevState = {
						element: props,
						isDehydrated: !1,
						cache: nextState.cache
					}, workInProgress.updateQueue.baseState = prevState, workInProgress.memoizedState = prevState, workInProgress.flags & 256) {
						workInProgress = mountHostRootWithoutHydrating(current, workInProgress, props, renderLanes);
						break a;
					} else if (props !== $$typeof) {
						$$typeof = createCapturedValueAtFiber(Error(formatProdErrorMessage(424)), workInProgress);
						queueHydrationError($$typeof);
						workInProgress = mountHostRootWithoutHydrating(current, workInProgress, props, renderLanes);
						break a;
					} else {
						current = workInProgress.stateNode.containerInfo;
						switch (current.nodeType) {
							case 9:
								current = current.body;
								break;
							default: current = "HTML" === current.nodeName ? current.ownerDocument.body : current;
						}
						nextHydratableInstance = getNextHydratable(current.firstChild);
						hydrationParentFiber = workInProgress;
						isHydrating = !0;
						hydrationErrors = null;
						rootOrSingletonContext = !0;
						renderLanes = mountChildFibers(workInProgress, null, props, renderLanes);
						for (workInProgress.child = renderLanes; renderLanes;) renderLanes.flags = renderLanes.flags & -3 | 0x8001000, renderLanes = renderLanes.sibling;
					}
					else {
						resetHydrationState();
						if (props === $$typeof) {
							workInProgress = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
							break a;
						}
						reconcileChildren(current, workInProgress, props, renderLanes);
					}
					workInProgress = workInProgress.child;
				}
				return workInProgress;
			case 26: return markRef(current, workInProgress), null === current ? (renderLanes = getResource(workInProgress.type, null, workInProgress.pendingProps, null)) ? workInProgress.memoizedState = renderLanes : isHydrating || (workInProgress.stateNode = createHoistableInstance(workInProgress.type, workInProgress.pendingProps, rootInstanceStackCursor.current, workInProgress)) : workInProgress.memoizedState = getResource(workInProgress.type, current.memoizedProps, workInProgress.pendingProps, current.memoizedState), null;
			case 27: return pushHostContext(workInProgress), null === current && isHydrating && (props = workInProgress.stateNode = resolveSingletonInstance(workInProgress.type, workInProgress.pendingProps, rootInstanceStackCursor.current), hydrationParentFiber = workInProgress, rootOrSingletonContext = !0, $$typeof = nextHydratableInstance, isSingletonScope(workInProgress.type) ? (previousHydratableOnEnteringScopedSingleton = $$typeof, nextHydratableInstance = getNextHydratable(props.firstChild)) : nextHydratableInstance = $$typeof), reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), markRef(current, workInProgress), null === current && (workInProgress.flags |= 4194304), workInProgress.child;
			case 5:
				if (null === current && isHydrating) {
					if ($$typeof = props = nextHydratableInstance) props = canHydrateInstance(props, workInProgress.type, workInProgress.pendingProps, rootOrSingletonContext), null !== props ? (workInProgress.stateNode = props, hydrationParentFiber = workInProgress, nextHydratableInstance = getNextHydratable(props.firstChild), rootOrSingletonContext = !1, $$typeof = !0) : $$typeof = !1;
					$$typeof || throwOnHydrationMismatch(workInProgress);
				}
				pushHostContext(workInProgress);
				$$typeof = workInProgress.type;
				prevState = workInProgress.pendingProps;
				nextState = null !== current ? current.memoizedProps : null;
				props = prevState.children;
				shouldSetTextContent($$typeof, prevState) ? props = null : null !== nextState && shouldSetTextContent($$typeof, nextState) && (workInProgress.flags |= 32);
				null !== workInProgress.memoizedState && ($$typeof = renderWithHooks(current, workInProgress, TransitionAwareHostComponent, null, null, renderLanes), HostTransitionContext._currentValue = $$typeof);
				markRef(current, workInProgress);
				reconcileChildren(current, workInProgress, props, renderLanes);
				return workInProgress.child;
			case 6:
				if (null === current && isHydrating) {
					if (current = renderLanes = nextHydratableInstance) renderLanes = canHydrateTextInstance(renderLanes, workInProgress.pendingProps, rootOrSingletonContext), null !== renderLanes ? (workInProgress.stateNode = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null, current = !0) : current = !1;
					current || throwOnHydrationMismatch(workInProgress);
				}
				return null;
			case 13: return updateSuspenseComponent(current, workInProgress, renderLanes);
			case 4: return pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo), props = workInProgress.pendingProps, null === current ? workInProgress.child = reconcileChildFibers(workInProgress, null, props, renderLanes) : reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 11: return updateForwardRef(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 7: return props = workInProgress.pendingProps, markRef(current, workInProgress), reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 8: return reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 12: return reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 10: return updateContextProvider(current, workInProgress, renderLanes);
			case 9: return $$typeof = workInProgress.type._context, props = workInProgress.pendingProps.children, prepareToReadContext(workInProgress), $$typeof = readContext($$typeof), props = props($$typeof), workInProgress.flags |= 1, reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 14: return updateMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 15: return updateSimpleMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 19: return updateSuspenseListComponent(current, workInProgress, renderLanes);
			case 31: return updateActivityComponent(current, workInProgress, renderLanes);
			case 22: return updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
			case 24: return prepareToReadContext(workInProgress), props = readContext(CacheContext), null === current ? ($$typeof = peekCacheFromPool(), null === $$typeof && ($$typeof = workInProgressRoot, prevState = createCache(), $$typeof.pooledCache = prevState, prevState.refCount++, null !== prevState && ($$typeof.pooledCacheLanes |= renderLanes), $$typeof = prevState), workInProgress.memoizedState = {
				parent: props,
				cache: $$typeof
			}, initializeUpdateQueue(workInProgress), pushProvider(workInProgress, CacheContext, $$typeof)) : (0 !== (current.lanes & renderLanes) && (cloneUpdateQueue(current, workInProgress), processUpdateQueue(workInProgress, null, null, renderLanes), suspendIfUpdateReadFromEntangledAsyncAction()), $$typeof = current.memoizedState, prevState = workInProgress.memoizedState, $$typeof.parent !== props ? ($$typeof = {
				parent: props,
				cache: props
			}, workInProgress.memoizedState = $$typeof, 0 === workInProgress.lanes && (workInProgress.memoizedState = workInProgress.updateQueue.baseState = $$typeof), pushProvider(workInProgress, CacheContext, props)) : (props = prevState.cache, pushProvider(workInProgress, CacheContext, props), props !== $$typeof.cache && propagateContextChanges(workInProgress, [CacheContext], renderLanes, !0))), reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 30: return null === workInProgress.stateNode && (workInProgress.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}), props = workInProgress.pendingProps, null != props.name && "auto" !== props.name ? workInProgress.flags |= null === current ? 18882560 : 18874368 : isHydrating && pushMaterializedTreeId(workInProgress), null !== current && current.memoizedProps.name !== props.name ? workInProgress.flags |= 4194816 : markRef(current, workInProgress), reconcileChildren(current, workInProgress, props.children, renderLanes), workInProgress.child;
			case 29: throw workInProgress.pendingProps;
		}
		throw Error(formatProdErrorMessage(156, workInProgress.tag));
	}
	function markUpdate(workInProgress) {
		workInProgress.flags |= 4;
	}
	function preloadInstanceAndSuspendIfNeeded(workInProgress, type, oldProps, newProps, renderLanes) {
		var JSCompiler_temp;
		if (JSCompiler_temp = 0 !== (workInProgress.mode & 32)) JSCompiler_temp = null === oldProps ? maySuspendCommit(type, newProps) : maySuspendCommit(type, newProps) && (newProps.src !== oldProps.src || newProps.srcSet !== oldProps.srcSet);
		if (JSCompiler_temp) {
			if (workInProgress.flags |= 16777216, (renderLanes & 335544128) === renderLanes) if (workInProgress.stateNode.complete) workInProgress.flags |= 8192;
			else if (shouldRemainOnPreviousScreen()) workInProgress.flags |= 8192;
			else throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
		} else workInProgress.flags &= -16777217;
	}
	function preloadResourceAndSuspendIfNeeded(workInProgress, resource) {
		if ("stylesheet" !== resource.type || 0 !== (resource.state.loading & 4)) workInProgress.flags &= -16777217;
		else if (workInProgress.flags |= 16777216, !preloadResource(resource)) if (shouldRemainOnPreviousScreen()) workInProgress.flags |= 8192;
		else throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
	}
	function scheduleRetryEffect(workInProgress, retryQueue) {
		null !== retryQueue && (workInProgress.flags |= 4);
		workInProgress.flags & 16384 && (retryQueue = 22 !== workInProgress.tag ? claimNextRetryLane() : 536870912, workInProgress.lanes |= retryQueue, workInProgressSuspendedRetryLanes |= retryQueue);
	}
	function cutOffTailIfNeeded(renderState, hasRenderedATailFallback) {
		if (!isHydrating) switch (renderState.tailMode) {
			case "visible": break;
			case "collapsed":
				for (var tailNode = renderState.tail, lastTailNode = null; null !== tailNode;) null !== tailNode.alternate && (lastTailNode = tailNode), tailNode = tailNode.sibling;
				null === lastTailNode ? hasRenderedATailFallback || null === renderState.tail ? renderState.tail = null : renderState.tail.sibling = null : lastTailNode.sibling = null;
				break;
			default:
				hasRenderedATailFallback = renderState.tail;
				for (tailNode = null; null !== hasRenderedATailFallback;) null !== hasRenderedATailFallback.alternate && (tailNode = hasRenderedATailFallback), hasRenderedATailFallback = hasRenderedATailFallback.sibling;
				null === tailNode ? renderState.tail = null : tailNode.sibling = null;
		}
	}
	function bubbleProperties(completedWork) {
		var didBailout = null !== completedWork.alternate && completedWork.alternate.child === completedWork.child, newChildLanes = 0, subtreeFlags = 0;
		if (didBailout) for (var child$113 = completedWork.child; null !== child$113;) newChildLanes |= child$113.lanes | child$113.childLanes, subtreeFlags |= child$113.subtreeFlags & 0x47f00000, subtreeFlags |= child$113.flags & 0x47f00000, child$113.return = completedWork, child$113 = child$113.sibling;
		else for (child$113 = completedWork.child; null !== child$113;) newChildLanes |= child$113.lanes | child$113.childLanes, subtreeFlags |= child$113.subtreeFlags, subtreeFlags |= child$113.flags, child$113.return = completedWork, child$113 = child$113.sibling;
		completedWork.subtreeFlags |= subtreeFlags;
		completedWork.childLanes = newChildLanes;
		return didBailout;
	}
	function completeWork(current, workInProgress, renderLanes) {
		var newProps = workInProgress.pendingProps;
		popTreeContext(workInProgress);
		switch (workInProgress.tag) {
			case 16:
			case 15:
			case 0:
			case 11:
			case 7:
			case 8:
			case 12:
			case 9:
			case 14: return bubbleProperties(workInProgress), null;
			case 1: return bubbleProperties(workInProgress), null;
			case 3:
				renderLanes = workInProgress.stateNode;
				newProps = null;
				null !== current && (newProps = current.memoizedState.cache);
				workInProgress.memoizedState.cache !== newProps && (workInProgress.flags |= 2048);
				popProvider(CacheContext);
				popHostContainer();
				renderLanes.pendingContext && (renderLanes.context = renderLanes.pendingContext, renderLanes.pendingContext = null);
				if (null === current || null === current.child) popHydrationState(workInProgress) ? markUpdate(workInProgress) : null === current || current.memoizedState.isDehydrated && 0 === (workInProgress.flags & 256) || (workInProgress.flags |= 1024, upgradeHydrationErrorsToRecoverable());
				bubbleProperties(workInProgress);
				return null;
			case 26:
				var type = workInProgress.type, nextResource = workInProgress.memoizedState;
				null === current ? (markUpdate(workInProgress), null !== nextResource ? (bubbleProperties(workInProgress), preloadResourceAndSuspendIfNeeded(workInProgress, nextResource)) : (bubbleProperties(workInProgress), preloadInstanceAndSuspendIfNeeded(workInProgress, type, null, newProps, renderLanes))) : nextResource ? nextResource !== current.memoizedState ? (markUpdate(workInProgress), bubbleProperties(workInProgress), preloadResourceAndSuspendIfNeeded(workInProgress, nextResource)) : (bubbleProperties(workInProgress), workInProgress.flags &= -16777217) : (current = current.memoizedProps, current !== newProps && markUpdate(workInProgress), bubbleProperties(workInProgress), preloadInstanceAndSuspendIfNeeded(workInProgress, type, current, newProps, renderLanes));
				return null;
			case 27:
				popHostContext(workInProgress);
				renderLanes = rootInstanceStackCursor.current;
				type = workInProgress.type;
				if (null !== current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if (!newProps) {
						if (null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
						bubbleProperties(workInProgress);
						workInProgress.subtreeFlags &= -33554433;
						return null;
					}
					current = contextStackCursor.current;
					popHydrationState(workInProgress) ? prepareToHydrateHostInstance(workInProgress, current) : (current = resolveSingletonInstance(type, newProps, renderLanes), workInProgress.stateNode = current, markUpdate(workInProgress));
				}
				bubbleProperties(workInProgress);
				workInProgress.subtreeFlags &= -33554433;
				return null;
			case 5:
				popHostContext(workInProgress);
				type = workInProgress.type;
				if (null !== current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if (!newProps) {
						if (null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
						bubbleProperties(workInProgress);
						workInProgress.subtreeFlags &= -33554433;
						return null;
					}
					nextResource = contextStackCursor.current;
					if (popHydrationState(workInProgress)) prepareToHydrateHostInstance(workInProgress, nextResource);
					else {
						var ownerDocument = getOwnerDocumentFromRootContainer(rootInstanceStackCursor.current);
						switch (nextResource) {
							case 1:
								nextResource = ownerDocument.createElementNS("http://www.w3.org/2000/svg", type);
								break;
							case 2:
								nextResource = ownerDocument.createElementNS("http://www.w3.org/1998/Math/MathML", type);
								break;
							default: switch (type) {
								case "svg":
									nextResource = ownerDocument.createElementNS("http://www.w3.org/2000/svg", type);
									break;
								case "math":
									nextResource = ownerDocument.createElementNS("http://www.w3.org/1998/Math/MathML", type);
									break;
								case "script":
									nextResource = ownerDocument.createElement("div");
									nextResource.innerHTML = "<script><\/script>";
									nextResource = nextResource.removeChild(nextResource.firstChild);
									break;
								case "select":
									nextResource = "string" === typeof newProps.is ? ownerDocument.createElement("select", { is: newProps.is }) : ownerDocument.createElement("select");
									newProps.multiple ? nextResource.multiple = !0 : newProps.size && (nextResource.size = newProps.size);
									break;
								default: nextResource = "string" === typeof newProps.is ? ownerDocument.createElement(type, { is: newProps.is }) : ownerDocument.createElement(type);
							}
						}
						nextResource[internalInstanceKey] = workInProgress;
						nextResource[internalPropsKey] = newProps;
						a: for (ownerDocument = workInProgress.child; null !== ownerDocument;) {
							if (5 === ownerDocument.tag || 6 === ownerDocument.tag) nextResource.appendChild(ownerDocument.stateNode);
							else if (4 !== ownerDocument.tag && 27 !== ownerDocument.tag && null !== ownerDocument.child) {
								ownerDocument.child.return = ownerDocument;
								ownerDocument = ownerDocument.child;
								continue;
							}
							if (ownerDocument === workInProgress) break a;
							for (; null === ownerDocument.sibling;) {
								if (null === ownerDocument.return || ownerDocument.return === workInProgress) break a;
								ownerDocument = ownerDocument.return;
							}
							ownerDocument.sibling.return = ownerDocument.return;
							ownerDocument = ownerDocument.sibling;
						}
						workInProgress.stateNode = nextResource;
						a: switch (setInitialProperties(nextResource, type, newProps), type) {
							case "button":
							case "input":
							case "select":
							case "textarea":
								newProps = !!newProps.autoFocus;
								break a;
							case "img":
								newProps = !0;
								break a;
							default: newProps = !1;
						}
						newProps && markUpdate(workInProgress);
					}
				}
				bubbleProperties(workInProgress);
				workInProgress.subtreeFlags &= -33554433;
				preloadInstanceAndSuspendIfNeeded(workInProgress, workInProgress.type, null === current ? null : current.memoizedProps, workInProgress.pendingProps, renderLanes);
				return null;
			case 6:
				if (current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if ("string" !== typeof newProps && null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
					current = rootInstanceStackCursor.current;
					if (popHydrationState(workInProgress)) {
						current = workInProgress.stateNode;
						renderLanes = workInProgress.memoizedProps;
						newProps = null;
						type = hydrationParentFiber;
						if (null !== type) switch (type.tag) {
							case 27:
							case 5: newProps = type.memoizedProps;
						}
						current[internalInstanceKey] = workInProgress;
						current = current.nodeValue === renderLanes || null !== newProps && !0 === newProps.suppressHydrationWarning || checkForUnmatchedText(current.nodeValue, renderLanes) ? !0 : !1;
						current || throwOnHydrationMismatch(workInProgress, !0);
					} else current = getOwnerDocumentFromRootContainer(current).createTextNode(newProps), current[internalInstanceKey] = workInProgress, workInProgress.stateNode = current;
				}
				bubbleProperties(workInProgress);
				return null;
			case 31:
				renderLanes = workInProgress.memoizedState;
				if (null === current || null !== current.memoizedState) {
					newProps = popHydrationState(workInProgress);
					if (null !== renderLanes) {
						if (null === current) {
							if (!newProps) throw Error(formatProdErrorMessage(318));
							current = workInProgress.memoizedState;
							current = null !== current ? current.dehydrated : null;
							if (!current) throw Error(formatProdErrorMessage(557));
							current[internalInstanceKey] = workInProgress;
						} else resetHydrationState(), 0 === (workInProgress.flags & 128) && (workInProgress.memoizedState = null), workInProgress.flags |= 4;
						bubbleProperties(workInProgress);
						current = !1;
					} else renderLanes = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = renderLanes), current = !0;
					if (!current) {
						if (workInProgress.flags & 256) return popSuspenseHandler(workInProgress), workInProgress;
						popSuspenseHandler(workInProgress);
						return null;
					}
					if (0 !== (workInProgress.flags & 128)) throw Error(formatProdErrorMessage(558));
				}
				bubbleProperties(workInProgress);
				return null;
			case 13:
				newProps = workInProgress.memoizedState;
				if (null === current || null !== current.memoizedState && null !== current.memoizedState.dehydrated) {
					type = popHydrationState(workInProgress);
					if (null !== newProps && null !== newProps.dehydrated) {
						if (null === current) {
							if (!type) throw Error(formatProdErrorMessage(318));
							type = workInProgress.memoizedState;
							type = null !== type ? type.dehydrated : null;
							if (!type) throw Error(formatProdErrorMessage(317));
							type[internalInstanceKey] = workInProgress;
						} else resetHydrationState(), 0 === (workInProgress.flags & 128) && (workInProgress.memoizedState = null), workInProgress.flags |= 4;
						bubbleProperties(workInProgress);
						type = !1;
					} else type = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = type), type = !0;
					if (!type) {
						if (workInProgress.flags & 256) return popSuspenseHandler(workInProgress), workInProgress;
						popSuspenseHandler(workInProgress);
						return null;
					}
				}
				popSuspenseHandler(workInProgress);
				if (0 !== (workInProgress.flags & 128)) return workInProgress.lanes = renderLanes, workInProgress;
				renderLanes = null !== newProps;
				current = null !== current && null !== current.memoizedState;
				renderLanes && (newProps = workInProgress.child, type = null, null !== newProps.alternate && null !== newProps.alternate.memoizedState && null !== newProps.alternate.memoizedState.cachePool && (type = newProps.alternate.memoizedState.cachePool.pool), nextResource = null, null !== newProps.memoizedState && null !== newProps.memoizedState.cachePool && (nextResource = newProps.memoizedState.cachePool.pool), nextResource !== type && (newProps.flags |= 2048));
				renderLanes !== current && renderLanes && (workInProgress.child.flags |= 8192);
				scheduleRetryEffect(workInProgress, workInProgress.updateQueue);
				bubbleProperties(workInProgress);
				return null;
			case 4: return popHostContainer(), null === current && listenToAllSupportedEvents(workInProgress.stateNode.containerInfo), workInProgress.flags |= 67108864, bubbleProperties(workInProgress), null;
			case 10: return popProvider(workInProgress.type), bubbleProperties(workInProgress), null;
			case 19:
				popSuspenseListContext(workInProgress);
				newProps = workInProgress.memoizedState;
				if (null === newProps) return bubbleProperties(workInProgress), null;
				type = 0 !== (workInProgress.flags & 128);
				nextResource = newProps.rendering;
				if (null === nextResource) if (type) cutOffTailIfNeeded(newProps, !1);
				else {
					if (0 !== workInProgressRootExitStatus || null !== current && 0 !== (current.flags & 128)) for (current = workInProgress.child; null !== current;) {
						nextResource = findFirstSuspended(current);
						if (null !== nextResource) {
							workInProgress.flags |= 128;
							cutOffTailIfNeeded(newProps, !1);
							current = nextResource.updateQueue;
							workInProgress.updateQueue = current;
							scheduleRetryEffect(workInProgress, current);
							workInProgress.subtreeFlags = 0;
							current = renderLanes;
							for (renderLanes = workInProgress.child; null !== renderLanes;) resetWorkInProgress(renderLanes, current), renderLanes = renderLanes.sibling;
							pushSuspenseListContext(workInProgress, suspenseStackCursor.current & 1 | 2);
							isHydrating && pushTreeFork(workInProgress, newProps.treeForkCount);
							return workInProgress.child;
						}
						current = current.sibling;
					}
					null !== newProps.tail && now() > workInProgressRootRenderTargetTime && (workInProgress.flags |= 128, type = !0, cutOffTailIfNeeded(newProps, !1), workInProgress.lanes = 4194304);
				}
				else {
					if (!type) if (current = findFirstSuspended(nextResource), null !== current) {
						if (workInProgress.flags |= 128, type = !0, current = current.updateQueue, workInProgress.updateQueue = current, scheduleRetryEffect(workInProgress, current), cutOffTailIfNeeded(newProps, !0), null === newProps.tail && "collapsed" !== newProps.tailMode && "visible" !== newProps.tailMode && !nextResource.alternate && !isHydrating) return bubbleProperties(workInProgress), null;
					} else 2 * now() - newProps.renderingStartTime > workInProgressRootRenderTargetTime && 536870912 !== renderLanes && (workInProgress.flags |= 128, type = !0, cutOffTailIfNeeded(newProps, !1), workInProgress.lanes = 4194304);
					newProps.isBackwards ? (nextResource.sibling = workInProgress.child, workInProgress.child = nextResource) : (current = newProps.last, null !== current ? current.sibling = nextResource : workInProgress.child = nextResource, newProps.last = nextResource);
				}
				if (null !== newProps.tail) {
					current = newProps.tail;
					a: {
						for (renderLanes = current; null !== renderLanes;) {
							if (null !== renderLanes.alternate) {
								renderLanes = !1;
								break a;
							}
							renderLanes = renderLanes.sibling;
						}
						renderLanes = !0;
					}
					newProps.rendering = current;
					newProps.tail = current.sibling;
					newProps.renderingStartTime = now();
					current.sibling = null;
					nextResource = suspenseStackCursor.current;
					nextResource = type ? nextResource & 1 | 2 : nextResource & 1;
					"visible" === newProps.tailMode || "collapsed" === newProps.tailMode || !renderLanes || isHydrating ? pushSuspenseListContext(workInProgress, nextResource) : (renderLanes = nextResource, push(suspenseHandlerStackCursor, workInProgress), push(suspenseStackCursor, renderLanes), null === shellBoundary && (shellBoundary = workInProgress));
					isHydrating && pushTreeFork(workInProgress, newProps.treeForkCount);
					return current;
				}
				bubbleProperties(workInProgress);
				return null;
			case 22:
			case 23: return popSuspenseHandler(workInProgress), popHiddenContext(), newProps = null !== workInProgress.memoizedState, null !== current ? null !== current.memoizedState !== newProps && (workInProgress.flags |= 8192) : newProps && (workInProgress.flags |= 8192), newProps ? 0 !== (renderLanes & 536870912) && 0 === (workInProgress.flags & 128) && (bubbleProperties(workInProgress), workInProgress.subtreeFlags & 6 && (workInProgress.flags |= 8192)) : bubbleProperties(workInProgress), renderLanes = workInProgress.updateQueue, null !== renderLanes && scheduleRetryEffect(workInProgress, renderLanes.retryQueue), renderLanes = null, null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (renderLanes = current.memoizedState.cachePool.pool), newProps = null, null !== workInProgress.memoizedState && null !== workInProgress.memoizedState.cachePool && (newProps = workInProgress.memoizedState.cachePool.pool), newProps !== renderLanes && (workInProgress.flags |= 2048), null !== current && pop(resumedCache), null;
			case 24: return renderLanes = null, null !== current && (renderLanes = current.memoizedState.cache), workInProgress.memoizedState.cache !== renderLanes && (workInProgress.flags |= 2048), popProvider(CacheContext), bubbleProperties(workInProgress), null;
			case 25: return null;
			case 30: return workInProgress.flags |= 33554432, bubbleProperties(workInProgress), null;
		}
		throw Error(formatProdErrorMessage(156, workInProgress.tag));
	}
	function unwindWork(current, workInProgress) {
		popTreeContext(workInProgress);
		switch (workInProgress.tag) {
			case 1: return current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 3: return popProvider(CacheContext), popHostContainer(), current = workInProgress.flags, 0 !== (current & 65536) && 0 === (current & 128) ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 26:
			case 27:
			case 5: return popHostContext(workInProgress), null;
			case 31:
				if (null !== workInProgress.memoizedState) {
					popSuspenseHandler(workInProgress);
					if (null === workInProgress.alternate) throw Error(formatProdErrorMessage(340));
					resetHydrationState();
				}
				current = workInProgress.flags;
				return current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 13:
				popSuspenseHandler(workInProgress);
				current = workInProgress.memoizedState;
				if (null !== current && null !== current.dehydrated) {
					if (null === workInProgress.alternate) throw Error(formatProdErrorMessage(340));
					resetHydrationState();
				}
				current = workInProgress.flags;
				return current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 19: return popSuspenseListContext(workInProgress), current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, current = workInProgress.memoizedState, null !== current && (current.rendering = null, current.tail = null), workInProgress.flags |= 4, workInProgress) : null;
			case 4: return popHostContainer(), null;
			case 10: return popProvider(workInProgress.type), null;
			case 22:
			case 23: return popSuspenseHandler(workInProgress), popHiddenContext(), null !== current && pop(resumedCache), current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 24: return popProvider(CacheContext), null;
			case 25: return null;
			default: return null;
		}
	}
	function unwindInterruptedWork(current, interruptedWork) {
		popTreeContext(interruptedWork);
		switch (interruptedWork.tag) {
			case 3:
				popProvider(CacheContext);
				popHostContainer();
				break;
			case 26:
			case 27:
			case 5:
				popHostContext(interruptedWork);
				break;
			case 4:
				popHostContainer();
				break;
			case 31:
				null !== interruptedWork.memoizedState && popSuspenseHandler(interruptedWork);
				break;
			case 13:
				popSuspenseHandler(interruptedWork);
				break;
			case 19:
				popSuspenseListContext(interruptedWork);
				break;
			case 10:
				popProvider(interruptedWork.type);
				break;
			case 22:
			case 23:
				popSuspenseHandler(interruptedWork);
				popHiddenContext();
				null !== current && pop(resumedCache);
				break;
			case 24: popProvider(CacheContext);
		}
	}
	function commitHookEffectListMount(flags, finishedWork) {
		try {
			var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
			if (null !== lastEffect) {
				var firstEffect = lastEffect.next;
				updateQueue = firstEffect;
				do {
					if ((updateQueue.tag & flags) === flags) {
						lastEffect = void 0;
						var create = updateQueue.create, inst = updateQueue.inst;
						lastEffect = create();
						inst.destroy = lastEffect;
					}
					updateQueue = updateQueue.next;
				} while (updateQueue !== firstEffect);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitHookEffectListUnmount(flags, finishedWork, nearestMountedAncestor$jscomp$0) {
		try {
			var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
			if (null !== lastEffect) {
				var firstEffect = lastEffect.next;
				updateQueue = firstEffect;
				do {
					if ((updateQueue.tag & flags) === flags) {
						var inst = updateQueue.inst, destroy = inst.destroy;
						if (void 0 !== destroy) {
							inst.destroy = void 0;
							lastEffect = finishedWork;
							var nearestMountedAncestor = nearestMountedAncestor$jscomp$0, destroy_ = destroy;
							try {
								destroy_();
							} catch (error) {
								captureCommitPhaseError(lastEffect, nearestMountedAncestor, error);
							}
						}
					}
					updateQueue = updateQueue.next;
				} while (updateQueue !== firstEffect);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitClassCallbacks(finishedWork) {
		var updateQueue = finishedWork.updateQueue;
		if (null !== updateQueue) {
			var instance = finishedWork.stateNode;
			try {
				commitCallbacks(updateQueue, instance);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
	}
	function safelyCallComponentWillUnmount(current, nearestMountedAncestor, instance) {
		instance.props = resolveClassComponentProps(current.type, current.memoizedProps);
		instance.state = current.memoizedState;
		try {
			instance.componentWillUnmount();
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		}
	}
	function safelyAttachRef(current, nearestMountedAncestor) {
		try {
			var ref = current.ref;
			if (null !== ref) {
				switch (current.tag) {
					case 26:
					case 27:
					case 5:
						var instanceToUse = current.stateNode;
						break;
					case 30:
						var instance = current.stateNode, name = getViewTransitionName(current.memoizedProps, instance);
						if (null === instance.ref || instance.ref.name !== name) instance.ref = createViewTransitionInstance(name);
						instanceToUse = instance.ref;
						break;
					case 7:
						if (null === current.stateNode) {
							var fragmentInstance = new FragmentInstance(current);
							traverseVisibleInstancesAndTextInstances(current.child, !1, addFragmentHandleToFiber, fragmentInstance, void 0, void 0);
							current.stateNode = fragmentInstance;
						}
						instanceToUse = current.stateNode;
						break;
					default: instanceToUse = current.stateNode;
				}
				"function" === typeof ref ? current.refCleanup = ref(instanceToUse) : ref.current = instanceToUse;
			}
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		}
	}
	function safelyDetachRef(current, nearestMountedAncestor) {
		var ref = current.ref, refCleanup = current.refCleanup;
		if (null !== ref) if ("function" === typeof refCleanup) try {
			refCleanup();
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		} finally {
			current.refCleanup = null, current = current.alternate, null != current && (current.refCleanup = null);
		}
		else if ("function" === typeof ref) try {
			ref(null);
		} catch (error$148) {
			captureCommitPhaseError(current, nearestMountedAncestor, error$148);
		}
		else ref.current = null;
	}
	function commitNewChildToFragmentInstances(fiber, parentFragmentInstances) {
		if ((5 === fiber.tag || 27 === fiber.tag || 6 === fiber.tag) && null === fiber.alternate && null !== parentFragmentInstances) for (var i = 0; i < parentFragmentInstances.length; i++) commitNewChildToFragmentInstance(fiber.stateNode, parentFragmentInstances[i]);
	}
	function commitFragmentInstanceInsertionEffects(fiber) {
		for (var parent = fiber.return; null !== parent;) {
			isFragmentInstanceParent(parent) && commitNewChildToFragmentInstance(fiber.stateNode, parent.stateNode);
			if (isFragmentInstanceHostBoundary(parent)) break;
			parent = parent.return;
		}
	}
	function commitFragmentInstanceDeletionEffects(fiber) {
		for (var parent = fiber.return; null !== parent;) {
			isFragmentInstanceParent(parent) && deleteChildFromFragmentInstance(fiber.stateNode, parent.stateNode);
			if (isFragmentInstanceHostBoundary(parent)) break;
			parent = parent.return;
		}
	}
	function isFragmentInstanceHostBoundary(fiber) {
		return 5 === fiber.tag || 3 === fiber.tag || 27 === fiber.tag;
	}
	function isFragmentInstanceParent(fiber) {
		return fiber && 7 === fiber.tag && null !== fiber.stateNode;
	}
	function commitHostMount(finishedWork) {
		var type = finishedWork.type, props = finishedWork.memoizedProps, instance = finishedWork.stateNode;
		try {
			a: switch (type) {
				case "button":
				case "input":
				case "select":
				case "textarea":
					props.autoFocus && instance.focus();
					break a;
				case "img": props.src ? instance.src = props.src : props.srcSet && (instance.srcset = props.srcSet);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitHostUpdate(finishedWork, newProps, oldProps) {
		try {
			var domElement = finishedWork.stateNode;
			updateProperties(domElement, finishedWork.type, oldProps, newProps);
			domElement[internalPropsKey] = newProps;
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function isHostParent(fiber) {
		return 5 === fiber.tag || 3 === fiber.tag || 26 === fiber.tag || 27 === fiber.tag && isSingletonScope(fiber.type) || 4 === fiber.tag;
	}
	function getHostSibling(fiber) {
		a: for (;;) {
			for (; null === fiber.sibling;) {
				if (null === fiber.return || isHostParent(fiber.return)) return null;
				fiber = fiber.return;
			}
			fiber.sibling.return = fiber.return;
			for (fiber = fiber.sibling; 5 !== fiber.tag && 6 !== fiber.tag && 18 !== fiber.tag;) {
				if (27 === fiber.tag && isSingletonScope(fiber.type)) continue a;
				if (fiber.flags & 2) continue a;
				if (null === fiber.child || 4 === fiber.tag) continue a;
				else fiber.child.return = fiber, fiber = fiber.child;
			}
			if (!(fiber.flags & 2)) return fiber.stateNode;
		}
	}
	function insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances) {
		var tag = node.tag;
		if (5 === tag || 6 === tag) tag = node.stateNode, before ? (9 === parent.nodeType ? parent.body : "HTML" === parent.nodeName ? parent.ownerDocument.body : parent).insertBefore(tag, before) : (before = 9 === parent.nodeType ? parent.body : "HTML" === parent.nodeName ? parent.ownerDocument.body : parent, before.appendChild(tag), parent = parent._reactRootContainer, null !== parent && void 0 !== parent || null !== before.onclick || (before.onclick = noop$1)), commitNewChildToFragmentInstances(node, parentFragmentInstances), viewTransitionMutationContext = !0;
		else if (4 !== tag && (27 === tag && (commitNewChildToFragmentInstances(node, parentFragmentInstances), parentFragmentInstances = null, isSingletonScope(node.type) && (parent = node.stateNode, before = null)), node = node.child, null !== node)) for (insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances), node = node.sibling; null !== node;) insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances), node = node.sibling;
	}
	function insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances) {
		var tag = node.tag;
		if (5 === tag || 6 === tag) tag = node.stateNode, before ? parent.insertBefore(tag, before) : parent.appendChild(tag), commitNewChildToFragmentInstances(node, parentFragmentInstances), viewTransitionMutationContext = !0;
		else if (4 !== tag && (27 === tag && (commitNewChildToFragmentInstances(node, parentFragmentInstances), parentFragmentInstances = null, isSingletonScope(node.type) && (parent = node.stateNode)), node = node.child, null !== node)) for (insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances), node = node.sibling; null !== node;) insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances), node = node.sibling;
	}
	function commitHostSingletonAcquisition(finishedWork) {
		var singleton = finishedWork.stateNode, props = finishedWork.memoizedProps;
		try {
			for (var type = finishedWork.type, attributes = singleton.attributes; attributes.length;) singleton.removeAttributeNode(attributes[0]);
			setInitialProperties(singleton, type, props);
			singleton[internalInstanceKey] = finishedWork;
			singleton[internalPropsKey] = props;
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	var shouldStartViewTransition = !1;
	var appearingViewTransitions = null;
	function trackEnterViewTransitions(placement) {
		if (30 === placement.tag || 0 !== (placement.subtreeFlags & 33554432)) shouldStartViewTransition = !0;
	}
	var viewTransitionCancelableChildren = null;
	function pushViewTransitionCancelableScope() {
		var prevChildren = viewTransitionCancelableChildren;
		viewTransitionCancelableChildren = null;
		return prevChildren;
	}
	var viewTransitionHostInstanceIdx = 0;
	function applyViewTransitionToHostInstances(fiber, name, className, collectMeasurements, stopAtNestedViewTransitions) {
		viewTransitionHostInstanceIdx = 0;
		return applyViewTransitionToHostInstancesRecursive(fiber.child, name, className, collectMeasurements, stopAtNestedViewTransitions);
	}
	function applyViewTransitionToHostInstancesRecursive(child, name, className, collectMeasurements, stopAtNestedViewTransitions) {
		for (var inViewport = !1; null !== child;) {
			if (5 === child.tag) {
				var instance = child.stateNode;
				if (null !== collectMeasurements) {
					var measurement = measureInstance(instance);
					collectMeasurements.push(measurement);
					measurement.view && (inViewport = !0);
				} else inViewport || measureInstance(instance).view && (inViewport = !0);
				shouldStartViewTransition = !0;
				applyViewTransitionName(instance, 0 === viewTransitionHostInstanceIdx ? name : name + "_" + viewTransitionHostInstanceIdx, className);
				viewTransitionHostInstanceIdx++;
			} else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions || applyViewTransitionToHostInstancesRecursive(child.child, name, className, collectMeasurements, stopAtNestedViewTransitions) && (inViewport = !0);
			child = child.sibling;
		}
		return inViewport;
	}
	function restoreViewTransitionOnHostInstances(child, stopAtNestedViewTransitions) {
		for (; null !== child;) {
			if (5 === child.tag) restoreViewTransitionName(child.stateNode, child.memoizedProps);
			else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions || restoreViewTransitionOnHostInstances(child.child, stopAtNestedViewTransitions);
			child = child.sibling;
		}
	}
	function commitAppearingPairViewTransitions(placement) {
		if (0 !== (placement.subtreeFlags & 18874368)) for (placement = placement.child; null !== placement;) {
			if (22 !== placement.tag || null === placement.memoizedState) {
				if (commitAppearingPairViewTransitions(placement), 30 === placement.tag && 0 !== (placement.flags & 18874368) && placement.stateNode.paired) {
					var props = placement.memoizedProps;
					if (null == props.name || "auto" === props.name) throw Error(formatProdErrorMessage(544));
					var name = props.name;
					props = getViewTransitionClassName(props.default, props.share);
					"none" !== props && (applyViewTransitionToHostInstances(placement, name, props, null, !1) || restoreViewTransitionOnHostInstances(placement.child, !1));
				}
			}
			placement = placement.sibling;
		}
	}
	function commitEnterViewTransitions(placement, gesture) {
		if (30 === placement.tag) {
			var state = placement.stateNode, props = placement.memoizedProps, name = getViewTransitionName(props, state), className = getViewTransitionClassName(props.default, state.paired ? props.share : props.enter);
			"none" !== className ? applyViewTransitionToHostInstances(placement, name, className, null, !1) ? (commitAppearingPairViewTransitions(placement), state.paired || gesture || scheduleViewTransitionEvent(placement, props.onEnter)) : restoreViewTransitionOnHostInstances(placement.child, !1) : commitAppearingPairViewTransitions(placement);
		} else if (0 !== (placement.subtreeFlags & 33554432)) for (placement = placement.child; null !== placement;) commitEnterViewTransitions(placement, gesture), placement = placement.sibling;
		else commitAppearingPairViewTransitions(placement);
	}
	function commitDeletedPairViewTransitions(deletion) {
		if (null !== appearingViewTransitions && 0 !== appearingViewTransitions.size) {
			var pairs = appearingViewTransitions;
			if (0 !== (deletion.subtreeFlags & 18874368)) for (deletion = deletion.child; null !== deletion;) {
				if (22 !== deletion.tag || null === deletion.memoizedState) {
					if (30 === deletion.tag && 0 !== (deletion.flags & 18874368)) {
						var props = deletion.memoizedProps, name = props.name;
						if (null != name && "auto" !== name) {
							var pair = pairs.get(name);
							if (void 0 !== pair) {
								var className = getViewTransitionClassName(props.default, props.share);
								"none" !== className && (applyViewTransitionToHostInstances(deletion, name, className, null, !1) ? (className = deletion.stateNode, pair.paired = className, className.paired = pair, scheduleViewTransitionEvent(deletion, props.onShare)) : restoreViewTransitionOnHostInstances(deletion.child, !1));
								pairs.delete(name);
								if (0 === pairs.size) break;
							}
						}
					}
					commitDeletedPairViewTransitions(deletion);
				}
				deletion = deletion.sibling;
			}
		}
	}
	function commitExitViewTransitions(deletion) {
		if (30 === deletion.tag) {
			var props = deletion.memoizedProps, name = getViewTransitionName(props, deletion.stateNode), pair = null !== appearingViewTransitions ? appearingViewTransitions.get(name) : void 0, className = getViewTransitionClassName(props.default, void 0 !== pair ? props.share : props.exit);
			"none" !== className && (applyViewTransitionToHostInstances(deletion, name, className, null, !1) ? void 0 !== pair ? (className = deletion.stateNode, pair.paired = className, className.paired = pair, appearingViewTransitions.delete(name), scheduleViewTransitionEvent(deletion, props.onShare)) : scheduleViewTransitionEvent(deletion, props.onExit) : restoreViewTransitionOnHostInstances(deletion.child, !1));
			null !== appearingViewTransitions && commitDeletedPairViewTransitions(deletion);
		} else if (0 !== (deletion.subtreeFlags & 33554432)) for (deletion = deletion.child; null !== deletion;) commitExitViewTransitions(deletion), deletion = deletion.sibling;
		else null !== appearingViewTransitions && commitDeletedPairViewTransitions(deletion);
	}
	function commitNestedViewTransitions(changedParent) {
		for (changedParent = changedParent.child; null !== changedParent;) {
			if (30 === changedParent.tag) {
				var props = changedParent.memoizedProps, name = getViewTransitionName(props, changedParent.stateNode);
				props = getViewTransitionClassName(props.default, props.update);
				changedParent.flags &= -5;
				"none" !== props && applyViewTransitionToHostInstances(changedParent, name, props, changedParent.memoizedState = [], !1);
			} else 0 !== (changedParent.subtreeFlags & 33554432) && commitNestedViewTransitions(changedParent);
			changedParent = changedParent.sibling;
		}
	}
	function restorePairedViewTransitions(parent) {
		if (0 !== (parent.subtreeFlags & 18874368)) for (parent = parent.child; null !== parent;) {
			if (22 !== parent.tag || null === parent.memoizedState) {
				if (30 === parent.tag && 0 !== (parent.flags & 18874368)) {
					var instance = parent.stateNode;
					null !== instance.paired && (instance.paired = null, restoreViewTransitionOnHostInstances(parent.child, !1));
				}
				restorePairedViewTransitions(parent);
			}
			parent = parent.sibling;
		}
	}
	function restoreEnterOrExitViewTransitions(fiber) {
		if (30 === fiber.tag) fiber.stateNode.paired = null, restoreViewTransitionOnHostInstances(fiber.child, !1), restorePairedViewTransitions(fiber);
		else if (0 !== (fiber.subtreeFlags & 33554432)) for (fiber = fiber.child; null !== fiber;) restoreEnterOrExitViewTransitions(fiber), fiber = fiber.sibling;
		else restorePairedViewTransitions(fiber);
	}
	function restoreNestedViewTransitions(changedParent) {
		for (changedParent = changedParent.child; null !== changedParent;) 30 === changedParent.tag ? restoreViewTransitionOnHostInstances(changedParent.child, !1) : 0 !== (changedParent.subtreeFlags & 33554432) && restoreNestedViewTransitions(changedParent), changedParent = changedParent.sibling;
	}
	function measureViewTransitionHostInstancesRecursive(parentViewTransition, child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions) {
		for (var inViewport = !1; null !== child;) {
			if (5 === child.tag) {
				var instance = child.stateNode;
				if (null !== previousMeasurements && viewTransitionHostInstanceIdx < previousMeasurements.length) {
					var previousMeasurement = previousMeasurements[viewTransitionHostInstanceIdx], nextMeasurement = measureInstance(instance);
					if (previousMeasurement.view || nextMeasurement.view) inViewport = !0;
					var JSCompiler_temp;
					if (JSCompiler_temp = 0 === (parentViewTransition.flags & 4)) if (nextMeasurement.clip) JSCompiler_temp = !0;
					else {
						JSCompiler_temp = previousMeasurement.rect;
						var newRect = nextMeasurement.rect;
						JSCompiler_temp = JSCompiler_temp.y !== newRect.y || JSCompiler_temp.x !== newRect.x || JSCompiler_temp.height !== newRect.height || JSCompiler_temp.width !== newRect.width;
					}
					JSCompiler_temp && (parentViewTransition.flags |= 4);
					nextMeasurement.abs ? nextMeasurement = !previousMeasurement.abs : (previousMeasurement = previousMeasurement.rect, nextMeasurement = nextMeasurement.rect, nextMeasurement = previousMeasurement.height !== nextMeasurement.height || previousMeasurement.width !== nextMeasurement.width);
					nextMeasurement && (parentViewTransition.flags |= 32);
				} else parentViewTransition.flags |= 32;
				0 !== (parentViewTransition.flags & 4) && applyViewTransitionName(instance, 0 === viewTransitionHostInstanceIdx ? newName : newName + "_" + viewTransitionHostInstanceIdx, className);
				inViewport && 0 !== (parentViewTransition.flags & 4) || (null === viewTransitionCancelableChildren && (viewTransitionCancelableChildren = []), viewTransitionCancelableChildren.push(instance, 0 === viewTransitionHostInstanceIdx ? oldName : oldName + "_" + viewTransitionHostInstanceIdx, child.memoizedProps));
				viewTransitionHostInstanceIdx++;
			} else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions ? parentViewTransition.flags |= child.flags & 32 : measureViewTransitionHostInstancesRecursive(parentViewTransition, child.child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions) && (inViewport = !0);
			child = child.sibling;
		}
		return inViewport;
	}
	function measureNestedViewTransitions(changedParent, gesture) {
		for (changedParent = changedParent.child; null !== changedParent;) {
			if (30 === changedParent.tag) {
				var props = changedParent.memoizedProps, state = changedParent.stateNode, name = getViewTransitionName(props, state), className = getViewTransitionClassName(props.default, props.update);
				if (gesture) {
					state = state.clones;
					var previousMeasurements = null === state ? null : state.map(measureClonedInstance);
				} else previousMeasurements = changedParent.memoizedState, changedParent.memoizedState = null;
				state = changedParent;
				var child = changedParent.child;
				viewTransitionHostInstanceIdx = 0;
				name = measureViewTransitionHostInstancesRecursive(state, child, name, name, className, previousMeasurements, !1);
				0 !== (changedParent.flags & 4) && name && (gesture || scheduleViewTransitionEvent(changedParent, props.onUpdate));
			} else 0 !== (changedParent.subtreeFlags & 33554432) && measureNestedViewTransitions(changedParent, gesture);
			changedParent = changedParent.sibling;
		}
	}
	var offscreenSubtreeIsHidden = !1;
	var offscreenSubtreeWasHidden = !1;
	var offscreenDirectParentIsHidden = !1;
	var needsFormReset = !1;
	var PossiblyWeakSet = "function" === typeof WeakSet ? WeakSet : Set;
	var nextEffect = null;
	var viewTransitionContextChanged = !1;
	var inUpdateViewTransition = !1;
	var rootViewTransitionAffected = !1;
	var rootViewTransitionNameCanceled = !1;
	function commitBeforeMutationEffects(root, firstChild, committedLanes) {
		root = root.containerInfo;
		eventsEnabled = _enabled;
		root = getActiveElementDeep(root);
		if (hasSelectionCapabilities(root)) {
			if ("selectionStart" in root) var JSCompiler_temp = {
				start: root.selectionStart,
				end: root.selectionEnd
			};
			else a: {
				JSCompiler_temp = (JSCompiler_temp = root.ownerDocument) && JSCompiler_temp.defaultView || window;
				var selection = JSCompiler_temp.getSelection && JSCompiler_temp.getSelection();
				if (selection && 0 !== selection.rangeCount) {
					JSCompiler_temp = selection.anchorNode;
					var anchorOffset = selection.anchorOffset, focusNode = selection.focusNode;
					selection = selection.focusOffset;
					try {
						JSCompiler_temp.nodeType, focusNode.nodeType;
					} catch (e$21) {
						JSCompiler_temp = null;
						break a;
					}
					var length = 0, start = -1, end = -1, indexWithinAnchor = 0, indexWithinFocus = 0, node = root, parentNode = null;
					b: for (;;) {
						for (var next;;) {
							node !== JSCompiler_temp || 0 !== anchorOffset && 3 !== node.nodeType || (start = length + anchorOffset);
							node !== focusNode || 0 !== selection && 3 !== node.nodeType || (end = length + selection);
							3 === node.nodeType && (length += node.nodeValue.length);
							if (null === (next = node.firstChild)) break;
							parentNode = node;
							node = next;
						}
						for (;;) {
							if (node === root) break b;
							parentNode === JSCompiler_temp && ++indexWithinAnchor === anchorOffset && (start = length);
							parentNode === focusNode && ++indexWithinFocus === selection && (end = length);
							if (null !== (next = node.nextSibling)) break;
							node = parentNode;
							parentNode = node.parentNode;
						}
						node = next;
					}
					JSCompiler_temp = -1 === start || -1 === end ? null : {
						start,
						end
					};
				} else JSCompiler_temp = null;
			}
			JSCompiler_temp = JSCompiler_temp || {
				start: 0,
				end: 0
			};
		} else JSCompiler_temp = null;
		selectionInformation = {
			focusedElem: root,
			selectionRange: JSCompiler_temp
		};
		_enabled = !1;
		committedLanes = (committedLanes & 335544064) === committedLanes;
		nextEffect = firstChild;
		for (firstChild = committedLanes ? 9270 : 1024; null !== nextEffect;) {
			root = nextEffect;
			if (committedLanes && (JSCompiler_temp = root.deletions, null !== JSCompiler_temp)) for (anchorOffset = 0; anchorOffset < JSCompiler_temp.length; anchorOffset++) committedLanes && commitExitViewTransitions(JSCompiler_temp[anchorOffset]);
			if (null === root.alternate && 0 !== (root.flags & 2)) committedLanes && trackEnterViewTransitions(root), commitBeforeMutationEffects_complete(committedLanes);
			else {
				if (22 === root.tag) {
					if (JSCompiler_temp = root.alternate, null !== root.memoizedState) {
						null !== JSCompiler_temp && null === JSCompiler_temp.memoizedState && committedLanes && commitExitViewTransitions(JSCompiler_temp);
						commitBeforeMutationEffects_complete(committedLanes);
						continue;
					} else if (null !== JSCompiler_temp && null !== JSCompiler_temp.memoizedState) {
						committedLanes && trackEnterViewTransitions(root);
						commitBeforeMutationEffects_complete(committedLanes);
						continue;
					}
				}
				JSCompiler_temp = root.child;
				0 !== (root.subtreeFlags & firstChild) && null !== JSCompiler_temp ? (JSCompiler_temp.return = root, nextEffect = JSCompiler_temp) : (committedLanes && commitNestedViewTransitions(root), commitBeforeMutationEffects_complete(committedLanes));
			}
		}
		appearingViewTransitions = null;
	}
	function commitBeforeMutationEffects_complete(isViewTransitionEligible$jscomp$0) {
		for (; null !== nextEffect;) {
			var fiber = nextEffect, isViewTransitionEligible = isViewTransitionEligible$jscomp$0, current = fiber.alternate, flags = fiber.flags;
			switch (fiber.tag) {
				case 0:
				case 11:
				case 15: break;
				case 1:
					if (0 !== (flags & 1024) && null !== current) {
						isViewTransitionEligible = void 0;
						flags = current.memoizedProps;
						current = current.memoizedState;
						var instance = fiber.stateNode;
						try {
							var resolvedPrevProps = resolveClassComponentProps(fiber.type, flags);
							isViewTransitionEligible = instance.getSnapshotBeforeUpdate(resolvedPrevProps, current);
							instance.__reactInternalSnapshotBeforeUpdate = isViewTransitionEligible;
						} catch (error) {
							captureCommitPhaseError(fiber, fiber.return, error);
						}
					}
					break;
				case 3:
					if (0 !== (flags & 1024)) {
						if (current = fiber.stateNode.containerInfo, isViewTransitionEligible = current.nodeType, 9 === isViewTransitionEligible) clearContainerSparingly(current);
						else if (1 === isViewTransitionEligible) switch (current.nodeName) {
							case "HEAD":
							case "HTML":
							case "BODY":
								clearContainerSparingly(current);
								break;
							default: current.textContent = "";
						}
					}
					break;
				case 5:
				case 26:
				case 27:
				case 6:
				case 4:
				case 17: break;
				case 30:
					isViewTransitionEligible && null !== current && (isViewTransitionEligible = getViewTransitionName(current.memoizedProps, current.stateNode), flags = fiber.memoizedProps, flags = getViewTransitionClassName(flags.default, flags.update), "none" !== flags && applyViewTransitionToHostInstances(current, isViewTransitionEligible, flags, current.memoizedState = [], !0));
					break;
				default: if (0 !== (flags & 1024)) throw Error(formatProdErrorMessage(163));
			}
			current = fiber.sibling;
			if (null !== current) {
				current.return = fiber.return;
				nextEffect = current;
				break;
			}
			nextEffect = fiber.return;
		}
	}
	function commitLayoutEffectOnFiber(finishedRoot, current, finishedWork) {
		var flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitHookEffectListMount(5, finishedWork);
				break;
			case 1:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				if (flags & 4) if (finishedRoot = finishedWork.stateNode, null === current) try {
					finishedRoot.componentDidMount();
				} catch (error) {
					captureCommitPhaseError(finishedWork, finishedWork.return, error);
				}
				else {
					var prevProps = resolveClassComponentProps(finishedWork.type, current.memoizedProps);
					current = current.memoizedState;
					try {
						finishedRoot.componentDidUpdate(prevProps, current, finishedRoot.__reactInternalSnapshotBeforeUpdate);
					} catch (error$146) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error$146);
					}
				}
				flags & 64 && commitClassCallbacks(finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 3:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				if (flags & 64 && (finishedRoot = finishedWork.updateQueue, null !== finishedRoot)) {
					current = null;
					if (null !== finishedWork.child) switch (finishedWork.child.tag) {
						case 27:
						case 5:
							current = finishedWork.child.stateNode;
							break;
						case 1: current = finishedWork.child.stateNode;
					}
					try {
						commitCallbacks(finishedRoot, current);
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				break;
			case 27: null === current && flags & 4 && commitHostSingletonAcquisition(finishedWork);
			case 26:
			case 5:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				null === current && flags & 4 && commitHostMount(finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 12:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				break;
			case 31:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
				break;
			case 13:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
				flags & 64 && (finishedRoot = finishedWork.memoizedState, null !== finishedRoot && (finishedRoot = finishedRoot.dehydrated, null !== finishedRoot && (finishedWork = retryDehydratedSuspenseBoundary.bind(null, finishedWork), registerSuspenseInstanceRetry(finishedRoot, finishedWork))));
				break;
			case 22:
				flags = null !== finishedWork.memoizedState || offscreenSubtreeIsHidden;
				if (!flags) {
					var newOffscreenSubtreeWasHidden = null !== current && null !== current.memoizedState || offscreenSubtreeWasHidden;
					current = offscreenSubtreeIsHidden;
					prevProps = offscreenSubtreeWasHidden;
					offscreenSubtreeIsHidden = flags;
					(offscreenSubtreeWasHidden = newOffscreenSubtreeWasHidden) && !prevProps ? (flags = 2, 0 !== (finishedWork.subtreeFlags & 8772) && (flags |= 1), recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, flags)) : recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
					offscreenSubtreeIsHidden = current;
					offscreenSubtreeWasHidden = prevProps;
				}
				break;
			case 30:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 7: flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
			default: recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
		}
	}
	function hideOrUnhideAllChildren(parentFiber, isHidden) {
		for (parentFiber = parentFiber.child; null !== parentFiber;) hideOrUnhideAllChildrenOnFiber(parentFiber, isHidden), parentFiber = parentFiber.sibling;
	}
	function hideOrUnhideAllChildrenOnFiber(fiber, isHidden) {
		switch (fiber.tag) {
			case 5:
			case 26:
				try {
					var instance = fiber.stateNode;
					if (isHidden) {
						var style = instance.style;
						"function" === typeof style.setProperty ? style.setProperty("display", "none", "important") : style.display = "none";
					} else {
						var instance$jscomp$0 = fiber.stateNode, styleProp = fiber.memoizedProps.style, display = void 0 !== styleProp && null !== styleProp && styleProp.hasOwnProperty("display") ? styleProp.display : null;
						instance$jscomp$0.style.display = null == display || "boolean" === typeof display ? "" : ("" + display).trim();
					}
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				hideOrUnhideNearestPortals(fiber, isHidden);
				break;
			case 6:
				try {
					fiber.stateNode.nodeValue = isHidden ? "" : fiber.memoizedProps, viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				break;
			case 18:
				try {
					var instance$jscomp$1 = fiber.stateNode;
					isHidden ? hideOrUnhideDehydratedBoundary(instance$jscomp$1, !0) : hideOrUnhideDehydratedBoundary(fiber.stateNode, !1);
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				break;
			case 22:
			case 23:
				null === fiber.memoizedState && hideOrUnhideAllChildren(fiber, isHidden);
				break;
			default: hideOrUnhideAllChildren(fiber, isHidden);
		}
	}
	function hideOrUnhideNearestPortals(parentFiber, isHidden$jscomp$0) {
		if (parentFiber.subtreeFlags & 67108864) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			a: {
				var fiber = parentFiber, isHidden = isHidden$jscomp$0;
				switch (fiber.tag) {
					case 4:
						hideOrUnhideAllChildrenOnFiber(fiber, isHidden);
						break a;
					case 22:
						null === fiber.memoizedState && hideOrUnhideNearestPortals(fiber, isHidden);
						break a;
					default: hideOrUnhideNearestPortals(fiber, isHidden);
				}
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function detachFiberAfterEffects(fiber) {
		var alternate = fiber.alternate;
		null !== alternate && (fiber.alternate = null, detachFiberAfterEffects(alternate));
		fiber.child = null;
		fiber.deletions = null;
		fiber.sibling = null;
		5 === fiber.tag && (alternate = fiber.stateNode, null !== alternate && detachDeletedInstance(alternate));
		fiber.stateNode = null;
		fiber.return = null;
		fiber.dependencies = null;
		fiber.memoizedProps = null;
		fiber.memoizedState = null;
		fiber.pendingProps = null;
		fiber.stateNode = null;
		fiber.updateQueue = null;
	}
	var hostParent = null;
	var hostParentIsContainer = !1;
	function recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, parent) {
		for (parent = parent.child; null !== parent;) commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, parent), parent = parent.sibling;
	}
	function commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, deletedFiber) {
		if (injectedHook && "function" === typeof injectedHook.onCommitFiberUnmount) try {
			injectedHook.onCommitFiberUnmount(rendererID, deletedFiber);
		} catch (err) {}
		switch (deletedFiber.tag) {
			case 26:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				deletedFiber.memoizedState ? deletedFiber.memoizedState.count-- : deletedFiber.stateNode && !offscreenSubtreeWasHidden && (deletedFiber = deletedFiber.stateNode, deletedFiber.parentNode.removeChild(deletedFiber));
				break;
			case 27:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				commitFragmentInstanceDeletionEffects(deletedFiber);
				var prevHostParent = hostParent, prevHostParentIsContainer = hostParentIsContainer;
				isSingletonScope(deletedFiber.type) && (hostParent = deletedFiber.stateNode, hostParentIsContainer = !1);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				releaseSingletonInstance(deletedFiber.stateNode, deletedFiber.type, deletedFiber.memoizedProps);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				break;
			case 5: offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor), commitFragmentInstanceDeletionEffects(deletedFiber);
			case 6:
				6 === deletedFiber.tag && commitFragmentInstanceDeletionEffects(deletedFiber);
				prevHostParent = hostParent;
				prevHostParentIsContainer = hostParentIsContainer;
				hostParent = null;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				if (null !== hostParent) if (hostParentIsContainer) try {
					(9 === hostParent.nodeType ? hostParent.body : "HTML" === hostParent.nodeName ? hostParent.ownerDocument.body : hostParent).removeChild(deletedFiber.stateNode), viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
				}
				else try {
					hostParent.removeChild(deletedFiber.stateNode), viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
				}
				break;
			case 18:
				null !== hostParent && (hostParentIsContainer ? (finishedRoot = hostParent, clearHydrationBoundary(9 === finishedRoot.nodeType ? finishedRoot.body : "HTML" === finishedRoot.nodeName ? finishedRoot.ownerDocument.body : finishedRoot, deletedFiber.stateNode), retryIfBlockedOn(finishedRoot)) : clearHydrationBoundary(hostParent, deletedFiber.stateNode));
				break;
			case 4:
				prevHostParent = hostParent;
				prevHostParentIsContainer = hostParentIsContainer;
				hostParent = deletedFiber.stateNode.containerInfo;
				hostParentIsContainer = !0;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				break;
			case 0:
			case 11:
			case 14:
			case 15:
				commitHookEffectListUnmount(2, deletedFiber, nearestMountedAncestor);
				offscreenSubtreeWasHidden || commitHookEffectListUnmount(4, deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 1:
				offscreenSubtreeWasHidden || (safelyDetachRef(deletedFiber, nearestMountedAncestor), prevHostParent = deletedFiber.stateNode, "function" === typeof prevHostParent.componentWillUnmount && safelyCallComponentWillUnmount(deletedFiber, nearestMountedAncestor, prevHostParent));
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 21:
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 22:
				offscreenSubtreeWasHidden = (prevHostParent = offscreenSubtreeWasHidden) || null !== deletedFiber.memoizedState;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				offscreenSubtreeWasHidden = prevHostParent;
				break;
			case 30:
				safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 7:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			default: recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
		}
	}
	function commitActivityHydrationCallbacks(finishedRoot, finishedWork) {
		if (null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot))) {
			finishedRoot = finishedRoot.dehydrated;
			try {
				retryIfBlockedOn(finishedRoot);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
	}
	function commitSuspenseHydrationCallbacks(finishedRoot, finishedWork) {
		if (null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot && (finishedRoot = finishedRoot.dehydrated, null !== finishedRoot)))) try {
			retryIfBlockedOn(finishedRoot);
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function getRetryCache(finishedWork) {
		switch (finishedWork.tag) {
			case 31:
			case 13:
			case 19:
				var retryCache = finishedWork.stateNode;
				null === retryCache && (retryCache = finishedWork.stateNode = new PossiblyWeakSet());
				return retryCache;
			case 22: return finishedWork = finishedWork.stateNode, retryCache = finishedWork._retryCache, null === retryCache && (retryCache = finishedWork._retryCache = new PossiblyWeakSet()), retryCache;
			default: throw Error(formatProdErrorMessage(435, finishedWork.tag));
		}
	}
	function attachSuspenseRetryListeners(finishedWork, wakeables) {
		var retryCache = getRetryCache(finishedWork);
		wakeables.forEach(function(wakeable) {
			if (!retryCache.has(wakeable)) {
				retryCache.add(wakeable);
				var retry = resolveRetryWakeable.bind(null, finishedWork, wakeable);
				wakeable.then(retry, retry);
			}
		});
	}
	function recursivelyTraverseMutationEffects(root$jscomp$0, parentFiber, lanes) {
		var deletions = parentFiber.deletions;
		if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
			var childToDelete = deletions[i], root = root$jscomp$0, returnFiber = parentFiber, parent = returnFiber;
			a: for (; null !== parent;) {
				switch (parent.tag) {
					case 27:
						if (isSingletonScope(parent.type)) {
							hostParent = parent.stateNode;
							hostParentIsContainer = !1;
							break a;
						}
						break;
					case 5:
						hostParent = parent.stateNode;
						hostParentIsContainer = !1;
						break a;
					case 3:
					case 4:
						hostParent = parent.stateNode.containerInfo;
						hostParentIsContainer = !0;
						break a;
				}
				parent = parent.return;
			}
			if (null === hostParent) throw Error(formatProdErrorMessage(160));
			commitDeletionEffectsOnFiber(root, returnFiber, childToDelete);
			hostParent = null;
			hostParentIsContainer = !1;
			root = childToDelete.alternate;
			null !== root && (root.return = null);
			childToDelete.return = null;
		}
		if (parentFiber.subtreeFlags & 13886) for (parentFiber = parentFiber.child; null !== parentFiber;) commitMutationEffectsOnFiber(parentFiber, root$jscomp$0, lanes), parentFiber = parentFiber.sibling;
	}
	var currentHoistableRoot = null;
	function commitMutationEffectsOnFiber(finishedWork, root, lanes) {
		var current = finishedWork.alternate, flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 14:
			case 15:
				if (flags & 4 && (current = finishedWork.updateQueue, current = null !== current ? current.events : null, null !== current)) for (var ii = 0; ii < current.length; ii++) {
					var _eventPayloads$ii2 = current[ii];
					_eventPayloads$ii2.ref.impl = _eventPayloads$ii2.nextImpl;
				}
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (commitHookEffectListUnmount(3, finishedWork, finishedWork.return), commitHookEffectListMount(3, finishedWork), commitHookEffectListUnmount(5, finishedWork, finishedWork.return));
				break;
			case 1:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				flags & 64 && offscreenSubtreeIsHidden && (finishedWork = finishedWork.updateQueue, null !== finishedWork && (root = finishedWork.callbacks, null !== root && (lanes = finishedWork.shared.hiddenCallbacks, finishedWork.shared.hiddenCallbacks = null === lanes ? root : lanes.concat(root))));
				break;
			case 26:
				ii = currentHoistableRoot;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				if (flags & 4) if (flags = null !== current ? current.memoizedState : null, lanes = finishedWork.memoizedState, null === current) if (null === lanes) if (null === finishedWork.stateNode) if (offscreenSubtreeIsHidden) finishedWork.stateNode = createHoistableInstance(finishedWork.type, finishedWork.memoizedProps, root.containerInfo, finishedWork);
				else {
					a: {
						root = finishedWork.type;
						lanes = finishedWork.memoizedProps;
						flags = ii.ownerDocument || ii;
						b: switch (root) {
							case "title":
								current = flags.getElementsByTagName("title")[0];
								if (!current || current[internalHoistableMarker] || current[internalInstanceKey] || "http://www.w3.org/2000/svg" === current.namespaceURI || current.hasAttribute("itemprop")) current = flags.createElement(root), flags.head.insertBefore(current, flags.querySelector("head > title"));
								setInitialProperties(current, root, lanes);
								current[internalInstanceKey] = finishedWork;
								markNodeAsHoistable(current);
								root = current;
								break a;
							case "link":
								if (ii = getHydratableHoistableCache("link", "href", flags).get(root + (lanes.href || ""))) {
									for (_eventPayloads$ii2 = 0; _eventPayloads$ii2 < ii.length; _eventPayloads$ii2++) if (current = ii[_eventPayloads$ii2], current.getAttribute("href") === (null == lanes.href || "" === lanes.href ? null : lanes.href) && current.getAttribute("rel") === (null == lanes.rel ? null : lanes.rel) && current.getAttribute("title") === (null == lanes.title ? null : lanes.title) && current.getAttribute("crossorigin") === (null == lanes.crossOrigin ? null : lanes.crossOrigin)) {
										ii.splice(_eventPayloads$ii2, 1);
										break b;
									}
								}
								current = flags.createElement(root);
								setInitialProperties(current, root, lanes);
								flags.head.appendChild(current);
								break;
							case "meta":
								if (ii = getHydratableHoistableCache("meta", "content", flags).get(root + (lanes.content || ""))) {
									for (_eventPayloads$ii2 = 0; _eventPayloads$ii2 < ii.length; _eventPayloads$ii2++) if (current = ii[_eventPayloads$ii2], current.getAttribute("content") === (null == lanes.content ? null : "" + lanes.content) && current.getAttribute("name") === (null == lanes.name ? null : lanes.name) && current.getAttribute("property") === (null == lanes.property ? null : lanes.property) && current.getAttribute("http-equiv") === (null == lanes.httpEquiv ? null : lanes.httpEquiv) && current.getAttribute("charset") === (null == lanes.charSet ? null : lanes.charSet)) {
										ii.splice(_eventPayloads$ii2, 1);
										break b;
									}
								}
								current = flags.createElement(root);
								setInitialProperties(current, root, lanes);
								flags.head.appendChild(current);
								break;
							default: throw Error(formatProdErrorMessage(468, root));
						}
						current[internalInstanceKey] = finishedWork;
						markNodeAsHoistable(current);
						root = current;
					}
					finishedWork.stateNode = root;
				}
				else offscreenSubtreeIsHidden || mountHoistable(ii, finishedWork.type, finishedWork.stateNode);
				else finishedWork.stateNode = acquireResource(ii, lanes, finishedWork.memoizedProps);
				else flags !== lanes ? (null === flags ? (root = current.stateNode, null === root || offscreenSubtreeWasHidden || root.parentNode.removeChild(root)) : flags.count--, null === lanes ? offscreenSubtreeIsHidden || mountHoistable(ii, finishedWork.type, finishedWork.stateNode) : acquireResource(ii, lanes, finishedWork.memoizedProps)) : null === lanes && null !== finishedWork.stateNode && commitHostUpdate(finishedWork, finishedWork.memoizedProps, current.memoizedProps);
				break;
			case 27:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				null !== current && flags & 4 && commitHostUpdate(finishedWork, finishedWork.memoizedProps, current.memoizedProps);
				break;
			case 5:
				ii = offscreenDirectParentIsHidden;
				offscreenDirectParentIsHidden = !1;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				offscreenDirectParentIsHidden = ii;
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				if (finishedWork.flags & 32) {
					root = finishedWork.stateNode;
					try {
						setTextContent(root, ""), viewTransitionMutationContext = !0;
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				flags & 4 && null != finishedWork.stateNode && (root = finishedWork.memoizedProps, commitHostUpdate(finishedWork, root, null !== current ? current.memoizedProps : root));
				flags & 1024 && (needsFormReset = !0);
				break;
			case 6:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				if (flags & 4) {
					if (null === finishedWork.stateNode) throw Error(formatProdErrorMessage(162));
					root = finishedWork.memoizedProps;
					lanes = finishedWork.stateNode;
					try {
						lanes.nodeValue = root, viewTransitionMutationContext = !0;
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				break;
			case 3:
				viewTransitionMutationContext = !1;
				tagCaches = null;
				ii = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(root.containerInfo);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				currentHoistableRoot = ii;
				commitReconciliationEffects(finishedWork);
				if (flags & 4 && null !== current && current.memoizedState.isDehydrated) try {
					retryIfBlockedOn(root.containerInfo);
				} catch (error) {
					captureCommitPhaseError(finishedWork, finishedWork.return, error);
				}
				needsFormReset && (needsFormReset = !1, recursivelyResetForms(finishedWork));
				viewTransitionMutationContext = !1;
				break;
			case 4:
				flags = offscreenDirectParentIsHidden;
				offscreenDirectParentIsHidden = offscreenSubtreeIsHidden;
				current = pushMutationContext();
				ii = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(finishedWork.stateNode.containerInfo);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				currentHoistableRoot = ii;
				viewTransitionMutationContext && inUpdateViewTransition && (rootViewTransitionAffected = !0);
				viewTransitionMutationContext = current;
				offscreenDirectParentIsHidden = flags;
				break;
			case 12:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				break;
			case 31:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 13:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				finishedWork.child.flags & 8192 && null !== finishedWork.memoizedState !== (null !== current && null !== current.memoizedState) && (globalMostRecentFallbackTime = now());
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 22:
				ii = null !== finishedWork.memoizedState;
				_eventPayloads$ii2 = null !== current && null !== current.memoizedState;
				var prevOffscreenSubtreeIsHidden = offscreenSubtreeIsHidden, prevOffscreenSubtreeWasHidden = offscreenSubtreeWasHidden, prevOffscreenDirectParentIsHidden$166 = offscreenDirectParentIsHidden;
				offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden || ii;
				offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden$166 || ii;
				offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden || _eventPayloads$ii2;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden;
				offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden$166;
				offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden;
				commitReconciliationEffects(finishedWork);
				flags & 8192 && (root = finishedWork.stateNode, root._visibility = ii ? root._visibility & -2 : root._visibility | 1, !ii || null === current || _eventPayloads$ii2 || offscreenSubtreeIsHidden || offscreenSubtreeWasHidden || (root = _eventPayloads$ii2 || offscreenSubtreeWasHidden, lanes = offscreenSubtreeIsHidden, current = offscreenSubtreeWasHidden, offscreenSubtreeIsHidden = ii || offscreenSubtreeIsHidden, offscreenSubtreeWasHidden = root, recursivelyTraverseDisappearLayoutEffects(finishedWork, 2), offscreenSubtreeIsHidden = lanes, offscreenSubtreeWasHidden = current), !ii && offscreenDirectParentIsHidden || hideOrUnhideAllChildren(finishedWork, ii));
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (lanes = root.retryQueue, null !== lanes && (root.retryQueue = null, attachSuspenseRetryListeners(finishedWork, lanes))));
				break;
			case 19:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 30:
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				flags = pushMutationContext();
				ii = inUpdateViewTransition;
				_eventPayloads$ii2 = (lanes & 335544064) === lanes;
				prevOffscreenSubtreeIsHidden = finishedWork.memoizedProps;
				inUpdateViewTransition = _eventPayloads$ii2 && "none" !== getViewTransitionClassName(prevOffscreenSubtreeIsHidden.default, prevOffscreenSubtreeIsHidden.update);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				_eventPayloads$ii2 && null !== current && viewTransitionMutationContext && (finishedWork.flags |= 4);
				inUpdateViewTransition = ii;
				viewTransitionMutationContext = flags;
				break;
			case 21: break;
			case 7: flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return)), current && null !== current.stateNode && (current.stateNode._fragmentFiber = finishedWork);
			default: recursivelyTraverseMutationEffects(root, finishedWork, lanes), commitReconciliationEffects(finishedWork);
		}
	}
	function commitReconciliationEffects(finishedWork) {
		var flags = finishedWork.flags;
		if (flags & 2) {
			try {
				for (var hostParentFiber, parentFiber = finishedWork.return; null !== parentFiber;) {
					if (isHostParent(parentFiber)) {
						hostParentFiber = parentFiber;
						break;
					}
					parentFiber = parentFiber.return;
				}
				parentFiber = null;
				for (var parent = finishedWork.return; null !== parent;) {
					if (isFragmentInstanceParent(parent)) {
						var fragmentInstance = parent.stateNode;
						null === parentFiber ? parentFiber = [fragmentInstance] : parentFiber.push(fragmentInstance);
					}
					if (isFragmentInstanceHostBoundary(parent)) break;
					parent = parent.return;
				}
				var JSCompiler_inline_result = parentFiber;
				if (null == hostParentFiber) throw Error(formatProdErrorMessage(160));
				switch (hostParentFiber.tag) {
					case 27:
						var parent$jscomp$0 = hostParentFiber.stateNode;
						insertOrAppendPlacementNode(finishedWork, getHostSibling(finishedWork), parent$jscomp$0, JSCompiler_inline_result);
						break;
					case 5:
						var parent$149 = hostParentFiber.stateNode;
						hostParentFiber.flags & 32 && (setTextContent(parent$149, ""), hostParentFiber.flags &= -33);
						insertOrAppendPlacementNode(finishedWork, getHostSibling(finishedWork), parent$149, JSCompiler_inline_result);
						break;
					case 3:
					case 4:
						var parent$151 = hostParentFiber.stateNode.containerInfo;
						insertOrAppendPlacementNodeIntoContainer(finishedWork, getHostSibling(finishedWork), parent$151, JSCompiler_inline_result);
						break;
					default: throw Error(formatProdErrorMessage(161));
				}
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
			finishedWork.flags &= -3;
		}
		flags & 4096 && (finishedWork.flags &= -4097);
	}
	function recursivelyResetForms(parentFiber) {
		if (parentFiber.subtreeFlags & 1024) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var fiber = parentFiber;
			recursivelyResetForms(fiber);
			5 === fiber.tag && fiber.flags & 1024 && (fiber = fiber.stateNode, _enabled = !0, fiber.reset(), _enabled = !1);
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseAfterMutationEffects(root, parentFiber) {
		if (parentFiber.subtreeFlags & 9270) for (parentFiber = parentFiber.child; null !== parentFiber;) commitAfterMutationEffectsOnFiber(parentFiber, root), parentFiber = parentFiber.sibling;
		else measureNestedViewTransitions(parentFiber, !1);
	}
	function commitAfterMutationEffectsOnFiber(finishedWork, root) {
		var current = finishedWork.alternate;
		if (null === current) commitEnterViewTransitions(finishedWork, !1);
		else switch (finishedWork.tag) {
			case 3:
				rootViewTransitionNameCanceled = viewTransitionContextChanged = !1;
				pushViewTransitionCancelableScope();
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				if (!viewTransitionContextChanged && !rootViewTransitionAffected) {
					finishedWork = viewTransitionCancelableChildren;
					if (null !== finishedWork) for (var i = 0; i < finishedWork.length; i += 3) {
						current = finishedWork[i];
						var oldName = finishedWork[i + 1];
						restoreViewTransitionName(current, finishedWork[i + 2]);
						current = current.ownerDocument.documentElement;
						null !== current && current.animate({
							opacity: [0, 0],
							pointerEvents: ["none", "none"]
						}, {
							duration: 0,
							fill: "forwards",
							pseudoElement: "::view-transition-group(" + oldName + ")"
						});
					}
					finishedWork = root.containerInfo;
					finishedWork = 9 === finishedWork.nodeType ? finishedWork.documentElement : finishedWork.ownerDocument.documentElement;
					null !== finishedWork && "" === finishedWork.style.viewTransitionName && (finishedWork.style.viewTransitionName = "none", finishedWork.animate({
						opacity: [0, 0],
						pointerEvents: ["none", "none"]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition-group(root)"
					}), finishedWork.animate({
						width: [0, 0],
						height: [0, 0]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition"
					}));
					rootViewTransitionNameCanceled = !0;
				}
				viewTransitionCancelableChildren = null;
				break;
			case 5:
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				break;
			case 4:
				i = viewTransitionContextChanged;
				viewTransitionContextChanged = !1;
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				viewTransitionContextChanged && (rootViewTransitionAffected = !0);
				viewTransitionContextChanged = i;
				break;
			case 22:
				null === finishedWork.memoizedState && (null !== current.memoizedState ? commitEnterViewTransitions(finishedWork, !1) : recursivelyTraverseAfterMutationEffects(root, finishedWork));
				break;
			case 30:
				i = viewTransitionContextChanged;
				oldName = pushViewTransitionCancelableScope();
				viewTransitionContextChanged = !1;
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				viewTransitionContextChanged && (finishedWork.flags |= 4);
				var props = finishedWork.memoizedProps, state = finishedWork.stateNode;
				root = getViewTransitionName(props, state);
				state = getViewTransitionName(current.memoizedProps, state);
				var className = getViewTransitionClassName(props.default, props.update);
				"none" === className ? root = !1 : (props = current.memoizedState, current.memoizedState = null, current = finishedWork.child, viewTransitionHostInstanceIdx = 0, root = measureViewTransitionHostInstancesRecursive(finishedWork, current, root, state, className, props, !0), viewTransitionHostInstanceIdx !== (null === props ? 0 : props.length) && (finishedWork.flags |= 32));
				0 !== (finishedWork.flags & 4) && root ? (scheduleViewTransitionEvent(finishedWork, finishedWork.memoizedProps.onUpdate), viewTransitionCancelableChildren = oldName) : null !== oldName && (oldName.push.apply(oldName, viewTransitionCancelableChildren), viewTransitionCancelableChildren = oldName);
				viewTransitionContextChanged = 0 !== (finishedWork.flags & 32) ? !0 : i;
				break;
			default: recursivelyTraverseAfterMutationEffects(root, finishedWork);
		}
	}
	function recursivelyTraverseLayoutEffects(root, parentFiber) {
		if (parentFiber.subtreeFlags & 8772) for (parentFiber = parentFiber.child; null !== parentFiber;) commitLayoutEffectOnFiber(root, parentFiber.alternate, parentFiber), parentFiber = parentFiber.sibling;
	}
	function recursivelyTraverseDisappearLayoutEffects(parentFiber, layoutEffectTraversalFlags$jscomp$0) {
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedWork = parentFiber, layoutEffectTraversalFlags = layoutEffectTraversalFlags$jscomp$0;
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 14:
				case 15:
					commitHookEffectListUnmount(4, finishedWork, finishedWork.return);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 1:
					safelyDetachRef(finishedWork, finishedWork.return);
					var instance = finishedWork.stateNode;
					"function" === typeof instance.componentWillUnmount && safelyCallComponentWillUnmount(finishedWork, finishedWork.return, instance);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 27: 0 !== (layoutEffectTraversalFlags & 2) && releaseSingletonInstance(finishedWork.stateNode, finishedWork.type, finishedWork.memoizedProps);
				case 5:
					safelyDetachRef(finishedWork, finishedWork.return);
					5 !== finishedWork.tag && 27 !== finishedWork.tag || commitFragmentInstanceDeletionEffects(finishedWork);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 6:
					commitFragmentInstanceDeletionEffects(finishedWork);
					break;
				case 26:
					safelyDetachRef(finishedWork, finishedWork.return);
					instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState || null === instance || offscreenSubtreeWasHidden || instance.parentNode.removeChild(instance);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 22:
					null === finishedWork.memoizedState && recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 30:
					safelyDetachRef(finishedWork, finishedWork.return);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 7: safelyDetachRef(finishedWork, finishedWork.return);
				default: recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseReappearLayoutEffects(finishedRoot$jscomp$0, parentFiber, layoutEffectTraversalFlags) {
		layoutEffectTraversalFlags = 0 !== (parentFiber.subtreeFlags & 8772) ? layoutEffectTraversalFlags : layoutEffectTraversalFlags & -2;
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var current = parentFiber.alternate, finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags, includeWorkInProgressEffects = 0 !== (layoutEffectTraversalFlags & 1);
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 15:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					commitHookEffectListMount(4, finishedWork);
					break;
				case 1:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					current = finishedWork;
					finishedRoot = current.stateNode;
					if ("function" === typeof finishedRoot.componentDidMount) try {
						finishedRoot.componentDidMount();
					} catch (error) {
						captureCommitPhaseError(current, current.return, error);
					}
					current = finishedWork;
					finishedRoot = current.updateQueue;
					if (null !== finishedRoot) {
						var instance = current.stateNode;
						try {
							var hiddenCallbacks = finishedRoot.shared.hiddenCallbacks;
							if (null !== hiddenCallbacks) for (finishedRoot.shared.hiddenCallbacks = null, finishedRoot = 0; finishedRoot < hiddenCallbacks.length; finishedRoot++) callCallback(hiddenCallbacks[finishedRoot], instance);
						} catch (error) {
							captureCommitPhaseError(current, current.return, error);
						}
					}
					includeWorkInProgressEffects && flags & 64 && commitClassCallbacks(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 27: 0 !== (layoutEffectTraversalFlags & 2) && commitHostSingletonAcquisition(finishedWork);
				case 5:
					5 !== finishedWork.tag && 27 !== finishedWork.tag || commitFragmentInstanceInsertionEffects(finishedWork);
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && null === current && flags & 4 && commitHostMount(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 6:
					commitFragmentInstanceInsertionEffects(finishedWork);
					break;
				case 26:
					instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState || null === instance || offscreenSubtreeIsHidden || mountHoistable(getHoistableRoot(instance.ownerDocument), finishedWork.type, instance);
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && null === current && flags & 4 && commitHostMount(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 12:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					break;
				case 31:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
					break;
				case 13:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
					break;
				case 22:
					null === finishedWork.memoizedState && recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 30:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 7: safelyAttachRef(finishedWork, finishedWork.return);
				default: recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function commitOffscreenPassiveMountEffects(current, finishedWork) {
		var previousCache = null;
		null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (previousCache = current.memoizedState.cachePool.pool);
		current = null;
		null !== finishedWork.memoizedState && null !== finishedWork.memoizedState.cachePool && (current = finishedWork.memoizedState.cachePool.pool);
		current !== previousCache && (null != current && current.refCount++, null != previousCache && releaseCache(previousCache));
	}
	function commitCachePassiveMountEffect(current, finishedWork) {
		current = null;
		null !== finishedWork.alternate && (current = finishedWork.alternate.memoizedState.cache);
		finishedWork = finishedWork.memoizedState.cache;
		finishedWork !== current && (finishedWork.refCount++, null != current && releaseCache(current));
	}
	function recursivelyTraversePassiveMountEffects(root, parentFiber, committedLanes, committedTransitions) {
		var isViewTransitionEligible = (committedLanes & 335544064) === committedLanes;
		if (parentFiber.subtreeFlags & (isViewTransitionEligible ? 10262 : 10256)) for (parentFiber = parentFiber.child; null !== parentFiber;) commitPassiveMountOnFiber(root, parentFiber, committedLanes, committedTransitions), parentFiber = parentFiber.sibling;
		else isViewTransitionEligible && restoreNestedViewTransitions(parentFiber);
	}
	function commitPassiveMountOnFiber(finishedRoot, finishedWork, committedLanes, committedTransitions) {
		var isViewTransitionEligible = (committedLanes & 335544064) === committedLanes;
		isViewTransitionEligible && null === finishedWork.alternate && null !== finishedWork.return && null !== finishedWork.return.alternate && restoreEnterOrExitViewTransitions(finishedWork);
		var flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				flags & 2048 && commitHookEffectListMount(9, finishedWork);
				break;
			case 1:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 3:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				isViewTransitionEligible && rootViewTransitionNameCanceled && (finishedRoot = finishedRoot.containerInfo, finishedRoot = 9 === finishedRoot.nodeType ? finishedRoot.body : "HTML" === finishedRoot.nodeName ? finishedRoot.ownerDocument.body : finishedRoot, "root" === finishedRoot.style.viewTransitionName && (finishedRoot.style.viewTransitionName = ""), finishedRoot = finishedRoot.ownerDocument.documentElement, null !== finishedRoot && "none" === finishedRoot.style.viewTransitionName && (finishedRoot.style.viewTransitionName = ""));
				flags & 2048 && (flags = null, null !== finishedWork.alternate && (flags = finishedWork.alternate.memoizedState.cache), finishedWork = finishedWork.memoizedState.cache, finishedWork !== flags && (finishedWork.refCount++, null != flags && releaseCache(flags)));
				break;
			case 12:
				if (flags & 2048) {
					recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
					flags = finishedWork.stateNode;
					try {
						var _finishedWork$memoize2 = finishedWork.memoizedProps, id = _finishedWork$memoize2.id, onPostCommit = _finishedWork$memoize2.onPostCommit;
						"function" === typeof onPostCommit && onPostCommit(id, null === finishedWork.alternate ? "mount" : "update", flags.passiveEffectDuration, -0);
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				} else recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 31:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 13:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 23: break;
			case 22:
				_finishedWork$memoize2 = finishedWork.stateNode;
				id = finishedWork.alternate;
				null !== finishedWork.memoizedState ? (isViewTransitionEligible && null !== id && null === id.memoizedState && restoreEnterOrExitViewTransitions(id), _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions) : recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork)) : (isViewTransitionEligible && null !== id && null !== id.memoizedState && restoreEnterOrExitViewTransitions(finishedWork), _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions) : (_finishedWork$memoize2._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, 0 !== (finishedWork.subtreeFlags & 10256) || !1)));
				flags & 2048 && commitOffscreenPassiveMountEffects(id, finishedWork);
				break;
			case 24:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
				break;
			case 30:
				isViewTransitionEligible && (flags = finishedWork.alternate, null !== flags && (restoreViewTransitionOnHostInstances(flags.child, !0), restoreViewTransitionOnHostInstances(finishedWork.child, !0)));
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			default: recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
		}
	}
	function recursivelyTraverseReconnectPassiveEffects(finishedRoot$jscomp$0, parentFiber, committedLanes$jscomp$0, committedTransitions$jscomp$0, includeWorkInProgressEffects) {
		includeWorkInProgressEffects = includeWorkInProgressEffects && (0 !== (parentFiber.subtreeFlags & 10256) || !1);
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, committedLanes = committedLanes$jscomp$0, committedTransitions = committedTransitions$jscomp$0, flags = finishedWork.flags;
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 15:
					recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
					commitHookEffectListMount(8, finishedWork);
					break;
				case 23: break;
				case 22:
					var instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState ? instance._visibility & 2 ? recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects) : recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork) : (instance._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects));
					includeWorkInProgressEffects && flags & 2048 && commitOffscreenPassiveMountEffects(finishedWork.alternate, finishedWork);
					break;
				case 24:
					recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
					includeWorkInProgressEffects && flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
					break;
				default: recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseAtomicPassiveEffects(finishedRoot$jscomp$0, parentFiber) {
		if (parentFiber.subtreeFlags & 10256) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags;
			switch (finishedWork.tag) {
				case 22:
					recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
					flags & 2048 && commitOffscreenPassiveMountEffects(finishedWork.alternate, finishedWork);
					break;
				case 24:
					recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
					flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
					break;
				default: recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	var suspenseyCommitFlag = 8192;
	function recursivelyAccumulateSuspenseyCommit(parentFiber, committedLanes, suspendedState) {
		if (parentFiber.subtreeFlags & suspenseyCommitFlag) for (parentFiber = parentFiber.child; null !== parentFiber;) accumulateSuspenseyCommitOnFiber(parentFiber, committedLanes, suspendedState), parentFiber = parentFiber.sibling;
	}
	function accumulateSuspenseyCommitOnFiber(fiber, committedLanes, suspendedState) {
		switch (fiber.tag) {
			case 26:
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				fiber.flags & suspenseyCommitFlag && (null !== fiber.memoizedState ? suspendResource(suspendedState, currentHoistableRoot, fiber.memoizedState, fiber.memoizedProps) : (fiber = fiber.stateNode, (committedLanes & 335544128) === committedLanes && suspendInstance(suspendedState, fiber)));
				break;
			case 5:
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				fiber.flags & suspenseyCommitFlag && (fiber = fiber.stateNode, (committedLanes & 335544128) === committedLanes && suspendInstance(suspendedState, fiber));
				break;
			case 3:
			case 4:
				var previousHoistableRoot = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(fiber.stateNode.containerInfo);
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				currentHoistableRoot = previousHoistableRoot;
				break;
			case 22:
				null === fiber.memoizedState && (previousHoistableRoot = fiber.alternate, null !== previousHoistableRoot && null !== previousHoistableRoot.memoizedState ? (previousHoistableRoot = suspenseyCommitFlag, suspenseyCommitFlag = 16777216, recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState), suspenseyCommitFlag = previousHoistableRoot) : recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState));
				break;
			case 30:
				if (0 !== (fiber.flags & suspenseyCommitFlag) && (previousHoistableRoot = fiber.memoizedProps.name, null != previousHoistableRoot && "auto" !== previousHoistableRoot)) {
					var state = fiber.stateNode;
					state.paired = null;
					null === appearingViewTransitions && (appearingViewTransitions = /* @__PURE__ */ new Map());
					appearingViewTransitions.set(previousHoistableRoot, state);
				}
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				break;
			default: recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
		}
	}
	function detachAlternateSiblings(parentFiber) {
		var previousFiber = parentFiber.alternate;
		if (null !== previousFiber && (parentFiber = previousFiber.child, null !== parentFiber)) {
			previousFiber.child = null;
			do
				previousFiber = parentFiber.sibling, parentFiber.sibling = null, parentFiber = previousFiber;
			while (null !== parentFiber);
		}
	}
	function recursivelyTraversePassiveUnmountEffects(parentFiber) {
		var deletions = parentFiber.deletions;
		if (0 !== (parentFiber.flags & 16)) {
			if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
				var childToDelete = deletions[i];
				nextEffect = childToDelete;
				commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
			}
			detachAlternateSiblings(parentFiber);
		}
		if (parentFiber.subtreeFlags & 10256) for (parentFiber = parentFiber.child; null !== parentFiber;) commitPassiveUnmountOnFiber(parentFiber), parentFiber = parentFiber.sibling;
	}
	function commitPassiveUnmountOnFiber(finishedWork) {
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				finishedWork.flags & 2048 && commitHookEffectListUnmount(9, finishedWork, finishedWork.return);
				break;
			case 3:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			case 12:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			case 22:
				var instance = finishedWork.stateNode;
				null !== finishedWork.memoizedState && instance._visibility & 2 && (null === finishedWork.return || 13 !== finishedWork.return.tag) ? (instance._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(finishedWork)) : recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			default: recursivelyTraversePassiveUnmountEffects(finishedWork);
		}
	}
	function recursivelyTraverseDisconnectPassiveEffects(parentFiber) {
		var deletions = parentFiber.deletions;
		if (0 !== (parentFiber.flags & 16)) {
			if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
				var childToDelete = deletions[i];
				nextEffect = childToDelete;
				commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
			}
			detachAlternateSiblings(parentFiber);
		}
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			deletions = parentFiber;
			switch (deletions.tag) {
				case 0:
				case 11:
				case 15:
					commitHookEffectListUnmount(8, deletions, deletions.return);
					recursivelyTraverseDisconnectPassiveEffects(deletions);
					break;
				case 22:
					i = deletions.stateNode;
					i._visibility & 2 && (i._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(deletions));
					break;
				default: recursivelyTraverseDisconnectPassiveEffects(deletions);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function commitPassiveUnmountEffectsInsideOfDeletedTree_begin(deletedSubtreeRoot, nearestMountedAncestor) {
		for (; null !== nextEffect;) {
			var fiber = nextEffect;
			switch (fiber.tag) {
				case 0:
				case 11:
				case 15:
					commitHookEffectListUnmount(8, fiber, nearestMountedAncestor);
					break;
				case 23:
				case 22:
					if (null !== fiber.memoizedState && null !== fiber.memoizedState.cachePool) {
						var cache = fiber.memoizedState.cachePool.pool;
						null != cache && cache.refCount++;
					}
					break;
				case 24: releaseCache(fiber.memoizedState.cache);
			}
			cache = fiber.child;
			if (null !== cache) cache.return = fiber, nextEffect = cache;
			else a: for (fiber = deletedSubtreeRoot; null !== nextEffect;) {
				cache = nextEffect;
				var sibling = cache.sibling, returnFiber = cache.return;
				detachFiberAfterEffects(cache);
				if (cache === fiber) {
					nextEffect = null;
					break a;
				}
				if (null !== sibling) {
					sibling.return = returnFiber;
					nextEffect = sibling;
					break a;
				}
				nextEffect = returnFiber;
			}
		}
	}
	var DefaultAsyncDispatcher = {
		getCacheForType: function(resourceType) {
			var cache = readContext(CacheContext), cacheForType = cache.data.get(resourceType);
			void 0 === cacheForType && (cacheForType = resourceType(), cache.data.set(resourceType, cacheForType));
			return cacheForType;
		},
		cacheSignal: function() {
			return readContext(CacheContext).controller.signal;
		}
	};
	var PossiblyWeakMap = "function" === typeof WeakMap ? WeakMap : Map;
	var executionContext = 0;
	var workInProgressRoot = null;
	var workInProgress = null;
	var workInProgressRootRenderLanes = 0;
	var workInProgressSuspendedReason = 0;
	var workInProgressThrownValue = null;
	var workInProgressRootDidSkipSuspendedSiblings = !1;
	var workInProgressRootIsPrerendering = !1;
	var workInProgressRootDidAttachPingListener = !1;
	var entangledRenderLanes = 0;
	var workInProgressRootExitStatus = 0;
	var workInProgressRootSkippedLanes = 0;
	var workInProgressRootInterleavedUpdatedLanes = 0;
	var workInProgressRootPingedLanes = 0;
	var workInProgressDeferredLane = 0;
	var workInProgressSuspendedRetryLanes = 0;
	var workInProgressRootConcurrentErrors = null;
	var workInProgressRootRecoverableErrors = null;
	var workInProgressRootDidIncludeRecursiveRenderUpdate = !1;
	var globalMostRecentFallbackTime = 0;
	var globalMostRecentTransitionTime = 0;
	var workInProgressRootRenderTargetTime = 1e400;
	var workInProgressTransitions = null;
	var legacyErrorBoundariesThatAlreadyFailed = null;
	var pendingEffectsStatus = 0;
	var pendingEffectsRoot = null;
	var pendingFinishedWork = null;
	var pendingEffectsLanes = 0;
	var pendingEffectsRemainingLanes = 0;
	var pendingPassiveTransitions = null;
	var pendingRecoverableErrors = null;
	var pendingViewTransition = null;
	var pendingViewTransitionEvents = null;
	var pendingTransitionTypes = null;
	var nestedUpdateCount = 0;
	var rootWithNestedUpdates = null;
	function requestUpdateLane() {
		return 0 !== (executionContext & 2) && 0 !== workInProgressRootRenderLanes ? workInProgressRootRenderLanes & -workInProgressRootRenderLanes : null !== ReactSharedInternals.T ? requestTransitionLane() : resolveUpdatePriority();
	}
	function requestDeferredLane() {
		if (0 === workInProgressDeferredLane) if (0 === (workInProgressRootRenderLanes & 536870912) || isHydrating) {
			var lane = nextTransitionDeferredLane;
			nextTransitionDeferredLane <<= 1;
			0 === (nextTransitionDeferredLane & 3932160) && (nextTransitionDeferredLane = 262144);
			workInProgressDeferredLane = lane;
		} else workInProgressDeferredLane = 536870912;
		lane = suspenseHandlerStackCursor.current;
		null !== lane && (lane.flags |= 32);
		return workInProgressDeferredLane;
	}
	function scheduleViewTransitionEvent(fiber, callback) {
		if (null != callback) {
			var state = fiber.stateNode, instance = state.ref;
			null === instance && (instance = state.ref = createViewTransitionInstance(getViewTransitionName(fiber.memoizedProps, state)));
			null === pendingViewTransitionEvents && (pendingViewTransitionEvents = []);
			pendingViewTransitionEvents.push(callback.bind(null, instance));
		}
	}
	function scheduleUpdateOnFiber(root, fiber, lane) {
		if (root === workInProgressRoot && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root.cancelPendingCommit) prepareFreshStack(root, 0), markRootSuspended(root, workInProgressRootRenderLanes, workInProgressDeferredLane, !1);
		markRootUpdated$1(root, lane);
		if (0 === (executionContext & 2) || root !== workInProgressRoot) root === workInProgressRoot && (0 === (executionContext & 2) && (workInProgressRootInterleavedUpdatedLanes |= lane), 4 === workInProgressRootExitStatus && markRootSuspended(root, workInProgressRootRenderLanes, workInProgressDeferredLane, !1)), ensureRootIsScheduled(root);
	}
	function performWorkOnRoot(root$jscomp$0, lanes, forceSync) {
		if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
		var shouldTimeSlice = !forceSync && 0 === (lanes & 127) && 0 === (lanes & root$jscomp$0.expiredLanes) || checkIfRootIsPrerendering(root$jscomp$0, lanes), exitStatus = shouldTimeSlice ? renderRootConcurrent(root$jscomp$0, lanes) : renderRootSync(root$jscomp$0, lanes, !0), renderWasConcurrent = shouldTimeSlice;
		do {
			if (0 === exitStatus) {
				workInProgressRootIsPrerendering && !shouldTimeSlice && markRootSuspended(root$jscomp$0, lanes, 0, !1);
				break;
			} else {
				forceSync = root$jscomp$0.current.alternate;
				if (renderWasConcurrent && !isRenderConsistentWithExternalStores(forceSync)) {
					exitStatus = renderRootSync(root$jscomp$0, lanes, !1);
					renderWasConcurrent = !1;
					continue;
				}
				if (2 === exitStatus) {
					renderWasConcurrent = lanes;
					if (root$jscomp$0.errorRecoveryDisabledLanes & renderWasConcurrent) var JSCompiler_inline_result = 0;
					else JSCompiler_inline_result = root$jscomp$0.pendingLanes & -536870913, JSCompiler_inline_result = 0 !== JSCompiler_inline_result ? JSCompiler_inline_result : JSCompiler_inline_result & 536870912 ? 536870912 : 0;
					if (0 !== JSCompiler_inline_result) {
						lanes = JSCompiler_inline_result;
						a: {
							var root = root$jscomp$0;
							exitStatus = workInProgressRootConcurrentErrors;
							var wasRootDehydrated = root.current.memoizedState.isDehydrated;
							wasRootDehydrated && (prepareFreshStack(root, JSCompiler_inline_result).flags |= 256);
							JSCompiler_inline_result = renderRootSync(root, JSCompiler_inline_result, !1);
							if (2 !== JSCompiler_inline_result && 6 !== JSCompiler_inline_result) {
								if (workInProgressRootDidAttachPingListener && !wasRootDehydrated) {
									root.errorRecoveryDisabledLanes |= renderWasConcurrent;
									workInProgressRootInterleavedUpdatedLanes |= renderWasConcurrent;
									exitStatus = 4;
									break a;
								}
								renderWasConcurrent = workInProgressRootRecoverableErrors;
								workInProgressRootRecoverableErrors = exitStatus;
								null !== renderWasConcurrent && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = renderWasConcurrent : workInProgressRootRecoverableErrors.push.apply(workInProgressRootRecoverableErrors, renderWasConcurrent));
							}
							exitStatus = JSCompiler_inline_result;
						}
						renderWasConcurrent = !1;
						if (2 !== exitStatus) continue;
					}
				}
				if (1 === exitStatus) {
					prepareFreshStack(root$jscomp$0, 0);
					markRootSuspended(root$jscomp$0, lanes, 0, !0);
					break;
				}
				a: {
					shouldTimeSlice = root$jscomp$0;
					renderWasConcurrent = exitStatus;
					switch (renderWasConcurrent) {
						case 0:
						case 1: throw Error(formatProdErrorMessage(345));
						case 4: if ((lanes & 4194048) !== lanes && (lanes & 62914560) !== lanes) break;
						case 6:
							markRootSuspended(shouldTimeSlice, lanes, workInProgressDeferredLane, !workInProgressRootDidSkipSuspendedSiblings);
							break a;
						case 2:
							workInProgressRootRecoverableErrors = null;
							break;
						case 3:
						case 5: break;
						default: throw Error(formatProdErrorMessage(329));
					}
					if ((lanes & 62914560) === lanes && (exitStatus = globalMostRecentFallbackTime + 300 - now(), 10 < exitStatus)) {
						markRootSuspended(shouldTimeSlice, lanes, workInProgressDeferredLane, !workInProgressRootDidSkipSuspendedSiblings);
						if (0 !== getNextLanes(shouldTimeSlice, 0, !0)) break a;
						pendingEffectsLanes = lanes;
						shouldTimeSlice.timeoutHandle = scheduleTimeout(completeRootWhenReady.bind(null, shouldTimeSlice, forceSync, workInProgressRootRecoverableErrors, workInProgressTransitions, workInProgressRootDidIncludeRecursiveRenderUpdate, lanes, workInProgressDeferredLane, workInProgressRootInterleavedUpdatedLanes, workInProgressSuspendedRetryLanes, workInProgressRootDidSkipSuspendedSiblings, renderWasConcurrent, "Throttled", -0, 0), exitStatus);
						break a;
					}
					completeRootWhenReady(shouldTimeSlice, forceSync, workInProgressRootRecoverableErrors, workInProgressTransitions, workInProgressRootDidIncludeRecursiveRenderUpdate, lanes, workInProgressDeferredLane, workInProgressRootInterleavedUpdatedLanes, workInProgressSuspendedRetryLanes, workInProgressRootDidSkipSuspendedSiblings, renderWasConcurrent, null, -0, 0);
				}
			}
			break;
		} while (1);
		ensureRootIsScheduled(root$jscomp$0);
	}
	function completeRootWhenReady(root, finishedWork, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason, completedRenderStartTime, completedRenderEndTime) {
		root.timeoutHandle = -1;
		var subtreeFlags = finishedWork.subtreeFlags, isViewTransitionEligible = (lanes & 335544064) === lanes;
		suspendedCommitReason = null;
		if (isViewTransitionEligible || subtreeFlags & 8192 || 16785408 === (subtreeFlags & 16785408)) {
			if (suspendedCommitReason = {
				stylesheets: null,
				count: 0,
				imgCount: 0,
				imgBytes: 0,
				suspenseyImages: [],
				waitingForImages: !0,
				waitingForViewTransition: !1,
				unsuspend: noop$1
			}, appearingViewTransitions = null, accumulateSuspenseyCommitOnFiber(finishedWork, lanes, suspendedCommitReason), isViewTransitionEligible && (subtreeFlags = suspendedCommitReason, isViewTransitionEligible = root.containerInfo, isViewTransitionEligible = (9 === isViewTransitionEligible.nodeType ? isViewTransitionEligible : isViewTransitionEligible.ownerDocument).__reactViewTransition, null != isViewTransitionEligible && (subtreeFlags.count++, subtreeFlags.waitingForViewTransition = !0, subtreeFlags = onUnsuspend.bind(subtreeFlags), isViewTransitionEligible.finished.then(subtreeFlags, subtreeFlags))), subtreeFlags = (lanes & 62914560) === lanes ? globalMostRecentFallbackTime - now() : (lanes & 4194048) === lanes ? globalMostRecentTransitionTime - now() : 0, subtreeFlags = waitForCommitToBeReady(suspendedCommitReason, subtreeFlags), null !== subtreeFlags) {
				pendingEffectsLanes = lanes;
				root.cancelPendingCommit = subtreeFlags(completeRoot.bind(null, root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason, null, completedRenderStartTime, completedRenderEndTime));
				markRootSuspended(root, lanes, spawnedLane, !didSkipSuspendedSiblings);
				return;
			}
		}
		completeRoot(root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason);
	}
	function isRenderConsistentWithExternalStores(finishedWork) {
		for (var node = finishedWork;;) {
			var tag = node.tag;
			if ((0 === tag || 11 === tag || 15 === tag) && node.flags & 16384 && (tag = node.updateQueue, null !== tag && (tag = tag.stores, null !== tag))) for (var i = 0; i < tag.length; i++) {
				var check = tag[i], getSnapshot = check.getSnapshot;
				check = check.value;
				try {
					if (!objectIs(getSnapshot(), check)) return !1;
				} catch (error) {
					return !1;
				}
			}
			tag = node.child;
			if (node.subtreeFlags & 16384 && null !== tag) tag.return = node, node = tag;
			else {
				if (node === finishedWork) break;
				for (; null === node.sibling;) {
					if (null === node.return || node.return === finishedWork) return !0;
					node = node.return;
				}
				node.sibling.return = node.return;
				node = node.sibling;
			}
		}
		return !0;
	}
	function markRootSuspended(root, suspendedLanes, spawnedLane, didAttemptEntireTree) {
		suspendedLanes = getEntangledLanes(root, suspendedLanes);
		suspendedLanes &= ~workInProgressRootPingedLanes;
		suspendedLanes &= ~workInProgressRootInterleavedUpdatedLanes;
		root.suspendedLanes |= suspendedLanes;
		root.pingedLanes &= ~suspendedLanes;
		didAttemptEntireTree && (root.warmLanes |= suspendedLanes);
		didAttemptEntireTree = root.expirationTimes;
		for (var lanes = suspendedLanes; 0 < lanes;) {
			var index$6 = 31 - clz32(lanes), lane = 1 << index$6;
			didAttemptEntireTree[index$6] = -1;
			lanes &= ~lane;
		}
		0 !== spawnedLane && markSpawnedDeferredLane(root, spawnedLane, suspendedLanes);
	}
	function flushSyncWork$1() {
		return 0 === (executionContext & 6) ? (flushSyncWorkAcrossRoots_impl(0, !1), !1) : !0;
	}
	function resetWorkInProgressStack() {
		if (null !== workInProgress) {
			if (0 === workInProgressSuspendedReason) var interruptedWork = workInProgress.return;
			else interruptedWork = workInProgress, lastContextDependency = currentlyRenderingFiber$1 = null, resetHooksOnUnwind(interruptedWork), thenableState$1 = null, thenableIndexCounter$1 = 0, interruptedWork = workInProgress;
			for (; null !== interruptedWork;) unwindInterruptedWork(interruptedWork.alternate, interruptedWork), interruptedWork = interruptedWork.return;
			workInProgress = null;
		}
	}
	function prepareFreshStack(root, lanes) {
		var timeoutHandle = root.timeoutHandle;
		-1 !== timeoutHandle && (root.timeoutHandle = -1, cancelTimeout(timeoutHandle));
		timeoutHandle = root.cancelPendingCommit;
		null !== timeoutHandle && (root.cancelPendingCommit = null, timeoutHandle());
		pendingEffectsLanes = 0;
		resetWorkInProgressStack();
		workInProgressRoot = root;
		workInProgress = timeoutHandle = createWorkInProgress(root.current, null);
		workInProgressRootRenderLanes = lanes;
		workInProgressSuspendedReason = 0;
		workInProgressThrownValue = null;
		workInProgressRootDidSkipSuspendedSiblings = !1;
		workInProgressRootIsPrerendering = checkIfRootIsPrerendering(root, lanes);
		workInProgressRootDidAttachPingListener = !1;
		workInProgressSuspendedRetryLanes = workInProgressDeferredLane = workInProgressRootPingedLanes = workInProgressRootInterleavedUpdatedLanes = workInProgressRootSkippedLanes = workInProgressRootExitStatus = 0;
		workInProgressRootRecoverableErrors = workInProgressRootConcurrentErrors = null;
		workInProgressRootDidIncludeRecursiveRenderUpdate = !1;
		entangledRenderLanes = getEntangledLanes(root, lanes);
		finishQueueingConcurrentUpdates();
		return timeoutHandle;
	}
	function handleThrow(root, thrownValue) {
		currentlyRenderingFiber = null;
		ReactSharedInternals.H = ContextOnlyDispatcher;
		thrownValue === SuspenseException || thrownValue === SuspenseActionException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 3) : thrownValue === SuspenseyCommitException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 4) : workInProgressSuspendedReason = thrownValue === SelectiveHydrationException ? 8 : null !== thrownValue && "object" === typeof thrownValue && "function" === typeof thrownValue.then ? 6 : 1;
		workInProgressThrownValue = thrownValue;
		null === workInProgress && (workInProgressRootExitStatus = 1, logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current)));
	}
	function shouldRemainOnPreviousScreen() {
		var handler = suspenseHandlerStackCursor.current;
		return null === handler ? !0 : (workInProgressRootRenderLanes & 4194048) === workInProgressRootRenderLanes ? null === shellBoundary ? !0 : !1 : (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes || 0 !== (workInProgressRootRenderLanes & 536870912) ? handler === shellBoundary : !1;
	}
	function pushDispatcher() {
		var prevDispatcher = ReactSharedInternals.H;
		ReactSharedInternals.H = ContextOnlyDispatcher;
		return null === prevDispatcher ? ContextOnlyDispatcher : prevDispatcher;
	}
	function pushAsyncDispatcher() {
		var prevAsyncDispatcher = ReactSharedInternals.A;
		ReactSharedInternals.A = DefaultAsyncDispatcher;
		return prevAsyncDispatcher;
	}
	function renderDidSuspendDelayIfPossible() {
		workInProgressRootExitStatus = 4;
		workInProgressRootDidSkipSuspendedSiblings || (workInProgressRootRenderLanes & 4194048) !== workInProgressRootRenderLanes && null !== suspenseHandlerStackCursor.current || (workInProgressRootIsPrerendering = !0);
		0 === (workInProgressRootSkippedLanes & 0x7ffffff) && 0 === (workInProgressRootInterleavedUpdatedLanes & 0x7ffffff) || null === workInProgressRoot || markRootSuspended(workInProgressRoot, workInProgressRootRenderLanes, workInProgressDeferredLane, !1);
	}
	function renderRootSync(root, lanes, shouldYieldForPrerendering) {
		var prevExecutionContext = executionContext;
		executionContext |= 2;
		var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
		if (workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes) workInProgressTransitions = null, prepareFreshStack(root, lanes);
		lanes = !1;
		var exitStatus = workInProgressRootExitStatus;
		a: do
			try {
				if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
					var unitOfWork = workInProgress, thrownValue = workInProgressThrownValue;
					switch (workInProgressSuspendedReason) {
						case 8:
							resetWorkInProgressStack();
							exitStatus = 6;
							break a;
						case 3:
						case 2:
						case 9:
						case 6:
							null === suspenseHandlerStackCursor.current && (lanes = !0);
							var reason = workInProgressSuspendedReason;
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, reason);
							if (shouldYieldForPrerendering && workInProgressRootIsPrerendering) {
								exitStatus = 0;
								break a;
							}
							break;
						default: reason = workInProgressSuspendedReason, workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, reason);
					}
				}
				workLoopSync();
				exitStatus = workInProgressRootExitStatus;
				break;
			} catch (thrownValue$184) {
				handleThrow(root, thrownValue$184);
			}
		while (1);
		lanes && root.shellSuspendCounter++;
		lastContextDependency = currentlyRenderingFiber$1 = null;
		executionContext = prevExecutionContext;
		ReactSharedInternals.H = prevDispatcher;
		ReactSharedInternals.A = prevAsyncDispatcher;
		null === workInProgress && (workInProgressRoot = null, workInProgressRootRenderLanes = 0, finishQueueingConcurrentUpdates());
		return exitStatus;
	}
	function workLoopSync() {
		for (; null !== workInProgress;) performUnitOfWork(workInProgress);
	}
	function renderRootConcurrent(root, lanes) {
		var prevExecutionContext = executionContext;
		executionContext |= 2;
		var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
		workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes ? (workInProgressTransitions = null, workInProgressRootRenderTargetTime = now() + 500, prepareFreshStack(root, lanes)) : workInProgressRootIsPrerendering = checkIfRootIsPrerendering(root, lanes);
		a: do
			try {
				if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
					lanes = workInProgress;
					var thrownValue = workInProgressThrownValue;
					b: switch (workInProgressSuspendedReason) {
						case 1:
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 1);
							break;
						case 2:
						case 9:
							if (isThenableResolved(thrownValue)) {
								workInProgressSuspendedReason = 0;
								workInProgressThrownValue = null;
								replaySuspendedUnitOfWork(lanes);
								break;
							}
							lanes = function() {
								2 !== workInProgressSuspendedReason && 9 !== workInProgressSuspendedReason || workInProgressRoot !== root || (workInProgressSuspendedReason = 7);
								ensureRootIsScheduled(root);
							};
							thrownValue.then(lanes, lanes);
							break a;
						case 3:
							workInProgressSuspendedReason = 7;
							break a;
						case 4:
							workInProgressSuspendedReason = 5;
							break a;
						case 7:
							isThenableResolved(thrownValue) ? (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, replaySuspendedUnitOfWork(lanes)) : (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root, lanes, thrownValue, 7));
							break;
						case 5:
							var resource = null;
							switch (workInProgress.tag) {
								case 26: resource = workInProgress.memoizedState;
								case 5:
								case 27:
									var hostFiber = workInProgress;
									if (resource ? preloadResource(resource) : hostFiber.stateNode.complete) {
										workInProgressSuspendedReason = 0;
										workInProgressThrownValue = null;
										var sibling = hostFiber.sibling;
										if (null !== sibling) workInProgress = sibling;
										else {
											var returnFiber = hostFiber.return;
											null !== returnFiber ? (workInProgress = returnFiber, completeUnitOfWork(returnFiber)) : workInProgress = null;
										}
										break b;
									}
							}
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 5);
							break;
						case 6:
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 6);
							break;
						case 8:
							resetWorkInProgressStack();
							workInProgressRootExitStatus = 6;
							break a;
						default: throw Error(formatProdErrorMessage(462));
					}
				}
				workLoopConcurrentByScheduler();
				break;
			} catch (thrownValue$186) {
				handleThrow(root, thrownValue$186);
			}
		while (1);
		lastContextDependency = currentlyRenderingFiber$1 = null;
		ReactSharedInternals.H = prevDispatcher;
		ReactSharedInternals.A = prevAsyncDispatcher;
		executionContext = prevExecutionContext;
		if (null !== workInProgress) return 0;
		workInProgressRoot = null;
		workInProgressRootRenderLanes = 0;
		finishQueueingConcurrentUpdates();
		return workInProgressRootExitStatus;
	}
	function workLoopConcurrentByScheduler() {
		for (; null !== workInProgress && !shouldYield();) performUnitOfWork(workInProgress);
	}
	function performUnitOfWork(unitOfWork) {
		var next = beginWork(unitOfWork.alternate, unitOfWork, entangledRenderLanes);
		unitOfWork.memoizedProps = unitOfWork.pendingProps;
		null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
	}
	function replaySuspendedUnitOfWork(unitOfWork) {
		var next = unitOfWork;
		var current = next.alternate;
		switch (next.tag) {
			case 15:
			case 0:
				next = replayFunctionComponent(current, next, next.pendingProps, next.type, void 0, workInProgressRootRenderLanes);
				break;
			case 11:
				next = replayFunctionComponent(current, next, next.pendingProps, next.type.render, next.ref, workInProgressRootRenderLanes);
				break;
			case 5:
				resetHooksOnUnwind(next);
				var fiber = next;
				fiber === hydrationParentFiber && (isHydrating ? (popToNextHostParent(fiber), 5 === fiber.tag && null != fiber.stateNode && (nextHydratableInstance = fiber.stateNode)) : (popToNextHostParent(fiber), isHydrating = !0));
			default: unwindInterruptedWork(current, next), next = workInProgress = resetWorkInProgress(next, entangledRenderLanes), next = beginWork(current, next, entangledRenderLanes);
		}
		unitOfWork.memoizedProps = unitOfWork.pendingProps;
		null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
	}
	function throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, suspendedReason) {
		lastContextDependency = currentlyRenderingFiber$1 = null;
		resetHooksOnUnwind(unitOfWork);
		thenableState$1 = null;
		thenableIndexCounter$1 = 0;
		var returnFiber = unitOfWork.return;
		try {
			if (throwException(root, returnFiber, unitOfWork, thrownValue, workInProgressRootRenderLanes)) {
				workInProgressRootExitStatus = 1;
				logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current));
				workInProgress = null;
				return;
			}
		} catch (error) {
			if (null !== returnFiber) throw workInProgress = returnFiber, error;
			workInProgressRootExitStatus = 1;
			logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current));
			workInProgress = null;
			return;
		}
		if (unitOfWork.flags & 32768) {
			if (isHydrating || 1 === suspendedReason) root = !0;
			else if (workInProgressRootIsPrerendering || 0 !== (workInProgressRootRenderLanes & 536870912)) root = !1;
			else if (workInProgressRootDidSkipSuspendedSiblings = root = !0, 2 === suspendedReason || 9 === suspendedReason || 3 === suspendedReason || 6 === suspendedReason) suspendedReason = suspenseHandlerStackCursor.current, null !== suspendedReason && 13 === suspendedReason.tag && (suspendedReason.flags |= 16384);
			unwindUnitOfWork(unitOfWork, root);
		} else completeUnitOfWork(unitOfWork);
	}
	function completeUnitOfWork(unitOfWork) {
		var completedWork = unitOfWork;
		do {
			if (0 !== (completedWork.flags & 32768)) {
				unwindUnitOfWork(completedWork, workInProgressRootDidSkipSuspendedSiblings);
				return;
			}
			unitOfWork = completedWork.return;
			var next = completeWork(completedWork.alternate, completedWork, entangledRenderLanes);
			if (null !== next) {
				workInProgress = next;
				return;
			}
			completedWork = completedWork.sibling;
			if (null !== completedWork) {
				workInProgress = completedWork;
				return;
			}
			workInProgress = completedWork = unitOfWork;
		} while (null !== completedWork);
		0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 5);
	}
	function unwindUnitOfWork(unitOfWork, skipSiblings) {
		do {
			var next = unwindWork(unitOfWork.alternate, unitOfWork);
			if (null !== next) {
				next.flags &= 32767;
				workInProgress = next;
				return;
			}
			next = unitOfWork.return;
			null !== next && (next.flags |= 32768, next.subtreeFlags = 0, next.deletions = null);
			if (!skipSiblings && (unitOfWork = unitOfWork.sibling, null !== unitOfWork)) {
				workInProgress = unitOfWork;
				return;
			}
			workInProgress = unitOfWork = next;
		} while (null !== unitOfWork);
		workInProgressRootExitStatus = 6;
		workInProgress = null;
	}
	function completeRoot(root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedState) {
		root.cancelPendingCommit = null;
		do
			flushPendingEffects();
		while (0 !== pendingEffectsStatus);
		if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
		if (null !== finishedWork) {
			if (finishedWork === root.current) throw Error(formatProdErrorMessage(177));
			root === workInProgressRoot && (workInProgress = workInProgressRoot = null, workInProgressRootRenderLanes = 0);
			pendingFinishedWork = finishedWork;
			pendingEffectsRoot = root;
			pendingEffectsLanes = lanes;
			pendingPassiveTransitions = transitions;
			pendingRecoverableErrors = recoverableErrors;
			commitRoot(root, finishedWork, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, suspendedState);
		}
	}
	function commitRoot(root, finishedWork, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, suspendedState) {
		var remainingLanes = finishedWork.lanes | finishedWork.childLanes;
		pendingEffectsRemainingLanes = remainingLanes;
		remainingLanes |= concurrentlyUpdatedLanes;
		markRootFinished(root, lanes, remainingLanes, spawnedLane, updatedLanes, suspendedRetryLanes);
		pendingViewTransitionEvents = null;
		(lanes & 335544064) === lanes ? (pendingTransitionTypes = claimQueuedTransitionTypes(root), spawnedLane = 10262) : (pendingTransitionTypes = null, spawnedLane = 10256);
		0 !== (finishedWork.subtreeFlags & spawnedLane) || 0 !== (finishedWork.flags & spawnedLane) ? (root.callbackNode = null, root.callbackPriority = 0, scheduleCallback$1(NormalPriority$1, function() {
			flushPassiveEffects();
			return null;
		})) : (root.callbackNode = null, root.callbackPriority = 0);
		shouldStartViewTransition = !1;
		spawnedLane = 0 !== (finishedWork.flags & 13878);
		if (0 !== (finishedWork.subtreeFlags & 13878) || spawnedLane) {
			spawnedLane = ReactSharedInternals.T;
			ReactSharedInternals.T = null;
			updatedLanes = ReactDOMSharedInternals.p;
			ReactDOMSharedInternals.p = 2;
			suspendedRetryLanes = executionContext;
			executionContext |= 4;
			try {
				commitBeforeMutationEffects(root, finishedWork, lanes);
			} finally {
				executionContext = suspendedRetryLanes, ReactDOMSharedInternals.p = updatedLanes, ReactSharedInternals.T = spawnedLane;
			}
		}
		pendingEffectsStatus = 1;
		shouldStartViewTransition ? pendingViewTransition = startViewTransition(suspendedState, root.containerInfo, pendingTransitionTypes, flushMutationEffects, flushLayoutEffects, flushAfterMutationEffects, flushSpawnedWork, flushPassiveEffects, reportViewTransitionError, null, null) : (flushMutationEffects(), flushLayoutEffects(), flushSpawnedWork());
	}
	function reportViewTransitionError(error) {
		if (0 !== pendingEffectsStatus) (0, pendingEffectsRoot.onRecoverableError)(error, { componentStack: null });
	}
	function flushAfterMutationEffects() {
		3 === pendingEffectsStatus && (pendingEffectsStatus = 0, commitAfterMutationEffectsOnFiber(pendingFinishedWork, pendingEffectsRoot), pendingEffectsStatus = 4);
	}
	function flushMutationEffects() {
		if (1 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, lanes = pendingEffectsLanes, rootMutationHasEffect = 0 !== (finishedWork.flags & 13878);
			if (0 !== (finishedWork.subtreeFlags & 13878) || rootMutationHasEffect) {
				rootMutationHasEffect = ReactSharedInternals.T;
				ReactSharedInternals.T = null;
				var previousPriority = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				var prevExecutionContext = executionContext;
				executionContext |= 4;
				try {
					inUpdateViewTransition = rootViewTransitionAffected = !1;
					commitMutationEffectsOnFiber(finishedWork, root, lanes);
					lanes = selectionInformation;
					var curFocusedElem = getActiveElementDeep(root.containerInfo), priorFocusedElem = lanes.focusedElem, priorSelectionRange = lanes.selectionRange;
					if (curFocusedElem !== priorFocusedElem && priorFocusedElem && priorFocusedElem.ownerDocument && containsNode(priorFocusedElem.ownerDocument.documentElement, priorFocusedElem)) {
						if (null !== priorSelectionRange && hasSelectionCapabilities(priorFocusedElem)) {
							var start = priorSelectionRange.start, end = priorSelectionRange.end;
							void 0 === end && (end = start);
							if ("selectionStart" in priorFocusedElem) priorFocusedElem.selectionStart = start, priorFocusedElem.selectionEnd = Math.min(end, priorFocusedElem.value.length);
							else {
								var doc = priorFocusedElem.ownerDocument || document, win = doc && doc.defaultView || window;
								if (win.getSelection) {
									var selection = win.getSelection(), length = priorFocusedElem.textContent.length, start$jscomp$0 = Math.min(priorSelectionRange.start, length), end$jscomp$0 = void 0 === priorSelectionRange.end ? start$jscomp$0 : Math.min(priorSelectionRange.end, length);
									!selection.extend && start$jscomp$0 > end$jscomp$0 && (curFocusedElem = end$jscomp$0, end$jscomp$0 = start$jscomp$0, start$jscomp$0 = curFocusedElem);
									var startMarker = getNodeForCharacterOffset(priorFocusedElem, start$jscomp$0), endMarker = getNodeForCharacterOffset(priorFocusedElem, end$jscomp$0);
									if (startMarker && endMarker && (1 !== selection.rangeCount || selection.anchorNode !== startMarker.node || selection.anchorOffset !== startMarker.offset || selection.focusNode !== endMarker.node || selection.focusOffset !== endMarker.offset)) {
										var range = doc.createRange();
										range.setStart(startMarker.node, startMarker.offset);
										selection.removeAllRanges();
										start$jscomp$0 > end$jscomp$0 ? (selection.addRange(range), selection.extend(endMarker.node, endMarker.offset)) : (range.setEnd(endMarker.node, endMarker.offset), selection.addRange(range));
									}
								}
							}
						}
						doc = [];
						for (selection = priorFocusedElem; selection = selection.parentNode;) 1 === selection.nodeType && doc.push({
							element: selection,
							left: selection.scrollLeft,
							top: selection.scrollTop
						});
						"function" === typeof priorFocusedElem.focus && priorFocusedElem.focus();
						for (priorFocusedElem = 0; priorFocusedElem < doc.length; priorFocusedElem++) {
							var info = doc[priorFocusedElem];
							info.element.scrollLeft = info.left;
							info.element.scrollTop = info.top;
						}
					}
					_enabled = !!eventsEnabled;
					selectionInformation = eventsEnabled = null;
				} finally {
					executionContext = prevExecutionContext, ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = rootMutationHasEffect;
				}
			}
			root.current = finishedWork;
			pendingEffectsStatus = 2;
		}
	}
	function flushLayoutEffects() {
		if (2 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, rootHasLayoutEffect = 0 !== (finishedWork.flags & 8772);
			if (0 !== (finishedWork.subtreeFlags & 8772) || rootHasLayoutEffect) {
				rootHasLayoutEffect = ReactSharedInternals.T;
				ReactSharedInternals.T = null;
				var previousPriority = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				var prevExecutionContext = executionContext;
				executionContext |= 4;
				try {
					commitLayoutEffectOnFiber(root, finishedWork.alternate, finishedWork);
				} finally {
					executionContext = prevExecutionContext, ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = rootHasLayoutEffect;
				}
			}
			pendingEffectsStatus = 3;
		}
	}
	function flushSpawnedWork() {
		if (4 === pendingEffectsStatus || 3 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var committedViewTransition = pendingViewTransition;
			pendingViewTransition = null;
			requestPaint();
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, lanes = pendingEffectsLanes, recoverableErrors = pendingRecoverableErrors, passiveSubtreeMask = (lanes & 335544064) === lanes ? 10262 : 10256;
			0 !== (finishedWork.subtreeFlags & passiveSubtreeMask) || 0 !== (finishedWork.flags & passiveSubtreeMask) ? pendingEffectsStatus = 5 : (pendingEffectsStatus = 0, pendingFinishedWork = pendingEffectsRoot = null, releaseRootPooledCache(root, root.pendingLanes));
			passiveSubtreeMask = root.pendingLanes;
			0 === passiveSubtreeMask && (legacyErrorBoundariesThatAlreadyFailed = null);
			lanesToEventPriority(lanes);
			finishedWork = finishedWork.stateNode;
			if (injectedHook && "function" === typeof injectedHook.onCommitFiberRoot) try {
				injectedHook.onCommitFiberRoot(rendererID, finishedWork, void 0, 128 === (finishedWork.current.flags & 128));
			} catch (err) {}
			if (null !== recoverableErrors) {
				finishedWork = ReactSharedInternals.T;
				passiveSubtreeMask = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				ReactSharedInternals.T = null;
				try {
					for (var onRecoverableError = root.onRecoverableError, i = 0; i < recoverableErrors.length; i++) {
						var recoverableError = recoverableErrors[i];
						onRecoverableError(recoverableError.value, { componentStack: recoverableError.stack });
					}
				} finally {
					ReactSharedInternals.T = finishedWork, ReactDOMSharedInternals.p = passiveSubtreeMask;
				}
			}
			recoverableErrors = pendingViewTransitionEvents;
			onRecoverableError = pendingTransitionTypes;
			pendingTransitionTypes = null;
			if (null !== recoverableErrors && (pendingViewTransitionEvents = null, null === onRecoverableError && (onRecoverableError = []), null !== committedViewTransition)) for (recoverableError = 0; recoverableError < recoverableErrors.length; recoverableError++) finishedWork = (0, recoverableErrors[recoverableError])(onRecoverableError), void 0 !== finishedWork && committedViewTransition.finished.finally(finishedWork);
			0 !== (pendingEffectsLanes & 3) && flushPendingEffects();
			ensureRootIsScheduled(root);
			passiveSubtreeMask = root.pendingLanes;
			0 !== (lanes & 261930) && 0 !== (passiveSubtreeMask & 42) ? root === rootWithNestedUpdates ? nestedUpdateCount++ : (nestedUpdateCount = 0, rootWithNestedUpdates = root) : (nestedUpdateCount = 0, rootWithNestedUpdates = null);
			flushSyncWorkAcrossRoots_impl(0, !1);
		}
	}
	function releaseRootPooledCache(root, remainingLanes) {
		0 === (root.pooledCacheLanes &= remainingLanes) && (remainingLanes = root.pooledCache, null != remainingLanes && (root.pooledCache = null, releaseCache(remainingLanes)));
	}
	function flushPendingEffects() {
		null !== pendingViewTransition && (pendingViewTransition.skipTransition(), pendingViewTransition = null);
		flushMutationEffects();
		flushLayoutEffects();
		flushSpawnedWork();
		return flushPassiveEffects();
	}
	function flushPassiveEffects() {
		if (5 !== pendingEffectsStatus) return !1;
		var root = pendingEffectsRoot, remainingLanes = pendingEffectsRemainingLanes;
		pendingEffectsRemainingLanes = 0;
		var renderPriority = lanesToEventPriority(pendingEffectsLanes), prevTransition = ReactSharedInternals.T, previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 32 > renderPriority ? 32 : renderPriority;
			ReactSharedInternals.T = null;
			renderPriority = pendingPassiveTransitions;
			pendingPassiveTransitions = null;
			var root$jscomp$0 = pendingEffectsRoot, lanes = pendingEffectsLanes;
			pendingEffectsStatus = 0;
			pendingFinishedWork = pendingEffectsRoot = null;
			pendingEffectsLanes = 0;
			if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(331));
			var prevExecutionContext = executionContext;
			executionContext |= 4;
			commitPassiveUnmountOnFiber(root$jscomp$0.current);
			commitPassiveMountOnFiber(root$jscomp$0, root$jscomp$0.current, lanes, renderPriority);
			executionContext = prevExecutionContext;
			flushSyncWorkAcrossRoots_impl(0, !1);
			if (injectedHook && "function" === typeof injectedHook.onPostCommitFiberRoot) try {
				injectedHook.onPostCommitFiberRoot(rendererID, root$jscomp$0);
			} catch (err) {}
			return !0;
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition, releaseRootPooledCache(root, remainingLanes);
		}
	}
	function captureCommitPhaseErrorOnRoot(rootFiber, sourceFiber, error) {
		sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
		sourceFiber = createRootErrorUpdate(rootFiber.stateNode, sourceFiber, 2);
		rootFiber = enqueueUpdate(rootFiber, sourceFiber, 2);
		null !== rootFiber && (markRootUpdated$1(rootFiber, 2), ensureRootIsScheduled(rootFiber));
	}
	function captureCommitPhaseError(sourceFiber, nearestMountedAncestor, error) {
		if (3 === sourceFiber.tag) captureCommitPhaseErrorOnRoot(sourceFiber, sourceFiber, error);
		else for (; null !== nearestMountedAncestor;) {
			if (3 === nearestMountedAncestor.tag) {
				captureCommitPhaseErrorOnRoot(nearestMountedAncestor, sourceFiber, error);
				break;
			} else if (1 === nearestMountedAncestor.tag) {
				var instance = nearestMountedAncestor.stateNode;
				if ("function" === typeof nearestMountedAncestor.type.getDerivedStateFromError || "function" === typeof instance.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(instance))) {
					sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
					error = createClassErrorUpdate(2);
					instance = enqueueUpdate(nearestMountedAncestor, error, 2);
					null !== instance && (initializeClassErrorUpdate(error, instance, nearestMountedAncestor, sourceFiber), markRootUpdated$1(instance, 2), ensureRootIsScheduled(instance));
					break;
				}
			}
			nearestMountedAncestor = nearestMountedAncestor.return;
		}
	}
	function attachPingListener(root, wakeable, lanes) {
		var pingCache = root.pingCache;
		if (null === pingCache) {
			pingCache = root.pingCache = new PossiblyWeakMap();
			var threadIDs = /* @__PURE__ */ new Set();
			pingCache.set(wakeable, threadIDs);
		} else threadIDs = pingCache.get(wakeable), void 0 === threadIDs && (threadIDs = /* @__PURE__ */ new Set(), pingCache.set(wakeable, threadIDs));
		threadIDs.has(lanes) || (workInProgressRootDidAttachPingListener = !0, threadIDs.add(lanes), root = pingSuspendedRoot.bind(null, root, wakeable, lanes), wakeable.then(root, root));
	}
	function pingSuspendedRoot(root, wakeable, pingedLanes) {
		var pingCache = root.pingCache;
		null !== pingCache && pingCache.delete(wakeable);
		root.pingedLanes |= root.suspendedLanes & pingedLanes;
		root.warmLanes &= ~pingedLanes;
		workInProgressRoot === root && (workInProgressRootRenderLanes & pingedLanes) === pingedLanes && (4 === workInProgressRootExitStatus || 3 === workInProgressRootExitStatus && (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes && 300 > now() - globalMostRecentFallbackTime ? 0 === (executionContext & 2) ? prepareFreshStack(root, 0) : workInProgressRootPingedLanes |= pingedLanes : workInProgressRootPingedLanes |= pingedLanes, workInProgressSuspendedRetryLanes === workInProgressRootRenderLanes && (workInProgressSuspendedRetryLanes = 0));
		ensureRootIsScheduled(root);
	}
	function retryTimedOutBoundary(boundaryFiber, retryLane) {
		0 === retryLane && (retryLane = claimNextRetryLane());
		boundaryFiber = enqueueConcurrentRenderForLane(boundaryFiber, retryLane);
		null !== boundaryFiber && (markRootUpdated$1(boundaryFiber, retryLane), ensureRootIsScheduled(boundaryFiber));
	}
	function retryDehydratedSuspenseBoundary(boundaryFiber) {
		var suspenseState = boundaryFiber.memoizedState, retryLane = 0;
		null !== suspenseState && (retryLane = suspenseState.retryLane);
		retryTimedOutBoundary(boundaryFiber, retryLane);
	}
	function resolveRetryWakeable(boundaryFiber, wakeable) {
		var retryLane = 0;
		switch (boundaryFiber.tag) {
			case 31:
			case 13:
				var retryCache = boundaryFiber.stateNode;
				var suspenseState = boundaryFiber.memoizedState;
				null !== suspenseState && (retryLane = suspenseState.retryLane);
				break;
			case 19:
				retryCache = boundaryFiber.stateNode;
				break;
			case 22:
				retryCache = boundaryFiber.stateNode._retryCache;
				break;
			default: throw Error(formatProdErrorMessage(314));
		}
		null !== retryCache && retryCache.delete(wakeable);
		retryTimedOutBoundary(boundaryFiber, retryLane);
	}
	function scheduleCallback$1(priorityLevel, callback) {
		return scheduleCallback$3(priorityLevel, callback);
	}
	var firstScheduledRoot = null;
	var lastScheduledRoot = null;
	var didScheduleMicrotask = !1;
	var mightHavePendingSyncWork = !1;
	var isFlushingWork = !1;
	var currentEventTransitionLane = 0;
	function ensureRootIsScheduled(root) {
		root !== lastScheduledRoot && null === root.next && (null === lastScheduledRoot ? firstScheduledRoot = lastScheduledRoot = root : lastScheduledRoot = lastScheduledRoot.next = root);
		mightHavePendingSyncWork = !0;
		didScheduleMicrotask || (didScheduleMicrotask = !0, scheduleImmediateRootScheduleTask());
	}
	function flushSyncWorkAcrossRoots_impl(syncTransitionLanes, onlyLegacy) {
		if (!isFlushingWork && mightHavePendingSyncWork) {
			isFlushingWork = !0;
			do {
				var didPerformSomeWork = !1;
				for (var root$190 = firstScheduledRoot; null !== root$190;) {
					if (!onlyLegacy) if (0 !== syncTransitionLanes) {
						var pendingLanes = root$190.pendingLanes;
						if (0 === pendingLanes) var JSCompiler_inline_result = 0;
						else {
							var suspendedLanes = root$190.suspendedLanes, pingedLanes = root$190.pingedLanes;
							JSCompiler_inline_result = (1 << 31 - clz32(42 | syncTransitionLanes) + 1) - 1;
							JSCompiler_inline_result &= pendingLanes & ~(suspendedLanes & ~pingedLanes);
							JSCompiler_inline_result = JSCompiler_inline_result & 0xc000095 ? JSCompiler_inline_result & 0xc000095 | 1 : JSCompiler_inline_result ? JSCompiler_inline_result | 2 : 0;
						}
						0 !== JSCompiler_inline_result && (didPerformSomeWork = !0, performSyncWorkOnRoot(root$190, JSCompiler_inline_result));
					} else JSCompiler_inline_result = workInProgressRootRenderLanes, JSCompiler_inline_result = getNextLanes(root$190, root$190 === workInProgressRoot ? JSCompiler_inline_result : 0, null !== root$190.cancelPendingCommit || -1 !== root$190.timeoutHandle), 0 === (JSCompiler_inline_result & 3) || checkIfRootIsPrerendering(root$190, JSCompiler_inline_result) || (didPerformSomeWork = !0, performSyncWorkOnRoot(root$190, JSCompiler_inline_result));
					root$190 = root$190.next;
				}
			} while (didPerformSomeWork);
			isFlushingWork = !1;
		}
	}
	function processRootScheduleInImmediateTask() {
		processRootScheduleInMicrotask();
	}
	function processRootScheduleInMicrotask() {
		mightHavePendingSyncWork = didScheduleMicrotask = !1;
		var syncTransitionLanes = 0;
		0 !== currentEventTransitionLane && shouldAttemptEagerTransition() && (syncTransitionLanes = currentEventTransitionLane);
		for (var currentTime = now(), prev = null, root = firstScheduledRoot; null !== root;) {
			var next = root.next, nextLanes = scheduleTaskForRootDuringMicrotask(root, currentTime);
			if (0 === nextLanes) root.next = null, null === prev ? firstScheduledRoot = next : prev.next = next, null === next && (lastScheduledRoot = prev);
			else if (prev = root, 0 !== syncTransitionLanes || 0 !== (nextLanes & 3)) mightHavePendingSyncWork = !0;
			root = next;
		}
		0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus || flushSyncWorkAcrossRoots_impl(syncTransitionLanes, !1);
		0 !== currentEventTransitionLane && (currentEventTransitionLane = 0);
	}
	function scheduleTaskForRootDuringMicrotask(root, currentTime) {
		for (var suspendedLanes = root.suspendedLanes, pingedLanes = root.pingedLanes, expirationTimes = root.expirationTimes, lanes = root.pendingLanes & -62914561; 0 < lanes;) {
			var index$5 = 31 - clz32(lanes), lane = 1 << index$5, expirationTime = expirationTimes[index$5];
			if (-1 === expirationTime) {
				if (0 === (lane & suspendedLanes) || 0 !== (lane & pingedLanes)) expirationTimes[index$5] = computeExpirationTime(lane, currentTime);
			} else expirationTime <= currentTime && (root.expiredLanes |= lane);
			lanes &= ~lane;
		}
		currentTime = workInProgressRoot;
		suspendedLanes = workInProgressRootRenderLanes;
		suspendedLanes = getNextLanes(root, root === currentTime ? suspendedLanes : 0, null !== root.cancelPendingCommit || -1 !== root.timeoutHandle);
		pingedLanes = root.callbackNode;
		if (0 === suspendedLanes || root === currentTime && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root.cancelPendingCommit) return null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes), root.callbackNode = null, root.callbackPriority = 0;
		if (0 === (suspendedLanes & 3) || checkIfRootIsPrerendering(root, suspendedLanes)) {
			currentTime = suspendedLanes & -suspendedLanes;
			if (currentTime === root.callbackPriority) return currentTime;
			null !== pingedLanes && cancelCallback$1(pingedLanes);
			switch (lanesToEventPriority(suspendedLanes)) {
				case 2:
				case 8:
					suspendedLanes = UserBlockingPriority;
					break;
				case 32:
					suspendedLanes = NormalPriority$1;
					break;
				case 268435456:
					suspendedLanes = IdlePriority;
					break;
				default: suspendedLanes = NormalPriority$1;
			}
			pingedLanes = performWorkOnRootViaSchedulerTask.bind(null, root);
			suspendedLanes = scheduleCallback$3(suspendedLanes, pingedLanes);
			root.callbackPriority = currentTime;
			root.callbackNode = suspendedLanes;
			return currentTime;
		}
		null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes);
		root.callbackPriority = 2;
		root.callbackNode = null;
		return 2;
	}
	function performWorkOnRootViaSchedulerTask(root, didTimeout) {
		if (0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus) return root.callbackNode = null, root.callbackPriority = 0, null;
		var originalCallbackNode = root.callbackNode;
		if (flushPendingEffects() && root.callbackNode !== originalCallbackNode) return null;
		var workInProgressRootRenderLanes$jscomp$0 = workInProgressRootRenderLanes;
		workInProgressRootRenderLanes$jscomp$0 = getNextLanes(root, root === workInProgressRoot ? workInProgressRootRenderLanes$jscomp$0 : 0, null !== root.cancelPendingCommit || -1 !== root.timeoutHandle);
		if (0 === workInProgressRootRenderLanes$jscomp$0) return null;
		performWorkOnRoot(root, workInProgressRootRenderLanes$jscomp$0, didTimeout);
		scheduleTaskForRootDuringMicrotask(root, now());
		return null != root.callbackNode && root.callbackNode === originalCallbackNode ? performWorkOnRootViaSchedulerTask.bind(null, root) : null;
	}
	function performSyncWorkOnRoot(root, lanes) {
		if (flushPendingEffects()) return null;
		performWorkOnRoot(root, lanes, !0);
	}
	function scheduleImmediateRootScheduleTask() {
		scheduleMicrotask(function() {
			0 !== (executionContext & 6) ? scheduleCallback$3(ImmediatePriority, processRootScheduleInImmediateTask) : processRootScheduleInMicrotask();
		});
	}
	function requestTransitionLane() {
		if (0 === currentEventTransitionLane) {
			var actionScopeLane = currentEntangledLane;
			0 === actionScopeLane && (actionScopeLane = nextTransitionUpdateLane, nextTransitionUpdateLane <<= 1, 0 === (nextTransitionUpdateLane & 261888) && (nextTransitionUpdateLane = 256));
			currentEventTransitionLane = actionScopeLane;
		}
		return currentEventTransitionLane;
	}
	function coerceFormActionProp(actionProp) {
		return null == actionProp || "symbol" === typeof actionProp || "boolean" === typeof actionProp ? null : "function" === typeof actionProp ? actionProp : sanitizeURL(actionProp);
	}
	function extractEvents$1(dispatchQueue, domEventName, maybeTargetInst, nativeEvent, nativeEventTarget) {
		if ("submit" === domEventName && maybeTargetInst && maybeTargetInst.stateNode === nativeEventTarget) {
			var action = coerceFormActionProp((nativeEventTarget[internalPropsKey] || null).action), submitter = nativeEvent.submitter;
			submitter && (domEventName = (domEventName = submitter[internalPropsKey] || null) ? coerceFormActionProp(domEventName.formAction) : submitter.getAttribute("formAction"), null !== domEventName && (action = domEventName, submitter = null));
			var event = new SyntheticEvent("action", "action", null, nativeEvent, nativeEventTarget);
			dispatchQueue.push({
				event,
				listeners: [{
					instance: null,
					listener: function() {
						if (nativeEvent.defaultPrevented) {
							if (0 !== currentEventTransitionLane) {
								var formData = new FormData(nativeEventTarget, submitter);
								startHostTransition(maybeTargetInst, {
									pending: !0,
									data: formData,
									method: nativeEventTarget.method,
									action
								}, null, formData);
							}
						} else "function" === typeof action && (event.preventDefault(), formData = new FormData(nativeEventTarget, submitter), startHostTransition(maybeTargetInst, {
							pending: !0,
							data: formData,
							method: nativeEventTarget.method,
							action
						}, action, formData));
					},
					currentTarget: nativeEventTarget
				}]
			});
		}
	}
	for (var i$jscomp$inline_1667 = 0; i$jscomp$inline_1667 < simpleEventPluginEvents.length; i$jscomp$inline_1667++) {
		var eventName$jscomp$inline_1668 = simpleEventPluginEvents[i$jscomp$inline_1667];
		registerSimpleEvent(eventName$jscomp$inline_1668.toLowerCase(), "on" + (eventName$jscomp$inline_1668[0].toUpperCase() + eventName$jscomp$inline_1668.slice(1)));
	}
	registerSimpleEvent(ANIMATION_END, "onAnimationEnd");
	registerSimpleEvent(ANIMATION_ITERATION, "onAnimationIteration");
	registerSimpleEvent(ANIMATION_START, "onAnimationStart");
	registerSimpleEvent("dblclick", "onDoubleClick");
	registerSimpleEvent("focusin", "onFocus");
	registerSimpleEvent("focusout", "onBlur");
	registerSimpleEvent(TRANSITION_RUN, "onTransitionRun");
	registerSimpleEvent(TRANSITION_START, "onTransitionStart");
	registerSimpleEvent(TRANSITION_CANCEL, "onTransitionCancel");
	registerSimpleEvent(TRANSITION_END, "onTransitionEnd");
	registerDirectEvent("onMouseEnter", ["mouseout", "mouseover"]);
	registerDirectEvent("onMouseLeave", ["mouseout", "mouseover"]);
	registerDirectEvent("onPointerEnter", ["pointerout", "pointerover"]);
	registerDirectEvent("onPointerLeave", ["pointerout", "pointerover"]);
	registerTwoPhaseEvent("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" "));
	registerTwoPhaseEvent("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));
	registerTwoPhaseEvent("onBeforeInput", [
		"compositionend",
		"keypress",
		"textInput",
		"paste"
	]);
	registerTwoPhaseEvent("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" "));
	registerTwoPhaseEvent("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" "));
	registerTwoPhaseEvent("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
	var mediaEventTypes = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" ");
	var nonDelegatedEvents = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(mediaEventTypes));
	function processDispatchQueue(dispatchQueue, eventSystemFlags) {
		eventSystemFlags = 0 !== (eventSystemFlags & 4);
		for (var i = 0; i < dispatchQueue.length; i++) {
			var _dispatchQueue$i = dispatchQueue[i], event = _dispatchQueue$i.event;
			_dispatchQueue$i = _dispatchQueue$i.listeners;
			a: {
				var previousInstance = void 0;
				if (eventSystemFlags) for (var i$jscomp$0 = _dispatchQueue$i.length - 1; 0 <= i$jscomp$0; i$jscomp$0--) {
					var _dispatchListeners$i = _dispatchQueue$i[i$jscomp$0], instance = _dispatchListeners$i.instance, currentTarget = _dispatchListeners$i.currentTarget;
					_dispatchListeners$i = _dispatchListeners$i.listener;
					if (instance !== previousInstance && event.isPropagationStopped()) break a;
					previousInstance = _dispatchListeners$i;
					event.currentTarget = currentTarget;
					try {
						previousInstance(event);
					} catch (error) {
						reportGlobalError(error);
					}
					event.currentTarget = null;
					previousInstance = instance;
				}
				else for (i$jscomp$0 = 0; i$jscomp$0 < _dispatchQueue$i.length; i$jscomp$0++) {
					_dispatchListeners$i = _dispatchQueue$i[i$jscomp$0];
					instance = _dispatchListeners$i.instance;
					currentTarget = _dispatchListeners$i.currentTarget;
					_dispatchListeners$i = _dispatchListeners$i.listener;
					if (instance !== previousInstance && event.isPropagationStopped()) break a;
					previousInstance = _dispatchListeners$i;
					event.currentTarget = currentTarget;
					try {
						previousInstance(event);
					} catch (error) {
						reportGlobalError(error);
					}
					event.currentTarget = null;
					previousInstance = instance;
				}
			}
		}
	}
	function listenToNonDelegatedEvent(domEventName, targetElement) {
		var JSCompiler_inline_result = targetElement[internalEventHandlersKey];
		void 0 === JSCompiler_inline_result && (JSCompiler_inline_result = targetElement[internalEventHandlersKey] = /* @__PURE__ */ new Set());
		var listenerSetKey = domEventName + "__bubble";
		JSCompiler_inline_result.has(listenerSetKey) || (addTrappedEventListener(targetElement, domEventName, 2, !1), JSCompiler_inline_result.add(listenerSetKey));
	}
	function listenToNativeEvent(domEventName, isCapturePhaseListener, target) {
		var eventSystemFlags = 0;
		isCapturePhaseListener && (eventSystemFlags |= 4);
		addTrappedEventListener(target, domEventName, eventSystemFlags, isCapturePhaseListener);
	}
	var listeningMarker = "_reactListening" + Math.random().toString(36).slice(2);
	function listenToAllSupportedEvents(rootContainerElement) {
		if (!rootContainerElement[listeningMarker]) {
			rootContainerElement[listeningMarker] = !0;
			allNativeEvents.forEach(function(domEventName) {
				"selectionchange" !== domEventName && (nonDelegatedEvents.has(domEventName) || listenToNativeEvent(domEventName, !1, rootContainerElement), listenToNativeEvent(domEventName, !0, rootContainerElement));
			});
			var ownerDocument = 9 === rootContainerElement.nodeType ? rootContainerElement : rootContainerElement.ownerDocument;
			null === ownerDocument || ownerDocument[listeningMarker] || (ownerDocument[listeningMarker] = !0, listenToNativeEvent("selectionchange", !1, ownerDocument));
		}
	}
	function addTrappedEventListener(targetContainer, domEventName, eventSystemFlags, isCapturePhaseListener) {
		switch (getEventPriority(domEventName)) {
			case 2:
				var listenerWrapper = dispatchDiscreteEvent;
				break;
			case 8:
				listenerWrapper = dispatchContinuousEvent;
				break;
			default: listenerWrapper = dispatchEvent;
		}
		eventSystemFlags = listenerWrapper.bind(null, domEventName, eventSystemFlags, targetContainer);
		listenerWrapper = void 0;
		!passiveBrowserEventsSupported || "touchstart" !== domEventName && "touchmove" !== domEventName && "wheel" !== domEventName || (listenerWrapper = !0);
		isCapturePhaseListener ? void 0 !== listenerWrapper ? targetContainer.addEventListener(domEventName, eventSystemFlags, {
			capture: !0,
			passive: listenerWrapper
		}) : targetContainer.addEventListener(domEventName, eventSystemFlags, !0) : void 0 !== listenerWrapper ? targetContainer.addEventListener(domEventName, eventSystemFlags, { passive: listenerWrapper }) : targetContainer.addEventListener(domEventName, eventSystemFlags, !1);
	}
	function dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, targetInst$jscomp$0, targetContainer) {
		var ancestorInst = targetInst$jscomp$0;
		if (0 === (eventSystemFlags & 1) && 0 === (eventSystemFlags & 2) && null !== targetInst$jscomp$0) a: for (;;) {
			if (null === targetInst$jscomp$0) return;
			var nodeTag = targetInst$jscomp$0.tag;
			if (3 === nodeTag || 4 === nodeTag) {
				var container = targetInst$jscomp$0.stateNode.containerInfo;
				if (container === targetContainer) break;
				if (4 === nodeTag) for (nodeTag = targetInst$jscomp$0.return; null !== nodeTag;) {
					var grandTag = nodeTag.tag;
					if ((3 === grandTag || 4 === grandTag) && nodeTag.stateNode.containerInfo === targetContainer) return;
					nodeTag = nodeTag.return;
				}
				for (; null !== container;) {
					nodeTag = getClosestInstanceFromNode(container);
					if (null === nodeTag) return;
					grandTag = nodeTag.tag;
					if (5 === grandTag || 6 === grandTag || 26 === grandTag || 27 === grandTag) {
						targetInst$jscomp$0 = ancestorInst = nodeTag;
						continue a;
					}
					container = container.parentNode;
				}
			}
			targetInst$jscomp$0 = targetInst$jscomp$0.return;
		}
		batchedUpdates$1(function() {
			var targetInst = ancestorInst, nativeEventTarget = getEventTarget(nativeEvent), dispatchQueue = [];
			a: {
				var reactName = topLevelEventsToReactNames.get(domEventName);
				if (void 0 !== reactName) {
					var SyntheticEventCtor = SyntheticEvent, reactEventType = domEventName;
					switch (domEventName) {
						case "keypress": if (0 === getEventCharCode(nativeEvent)) break a;
						case "keydown":
						case "keyup":
							SyntheticEventCtor = SyntheticKeyboardEvent;
							break;
						case "focusin":
							reactEventType = "focus";
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "focusout":
							reactEventType = "blur";
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "beforeblur":
						case "afterblur":
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "click": if (2 === nativeEvent.button) break a;
						case "auxclick":
						case "dblclick":
						case "mousedown":
						case "mousemove":
						case "mouseup":
						case "mouseout":
						case "mouseover":
						case "contextmenu":
							SyntheticEventCtor = SyntheticMouseEvent;
							break;
						case "drag":
						case "dragend":
						case "dragenter":
						case "dragexit":
						case "dragleave":
						case "dragover":
						case "dragstart":
						case "drop":
							SyntheticEventCtor = SyntheticDragEvent;
							break;
						case "touchcancel":
						case "touchend":
						case "touchmove":
						case "touchstart":
							SyntheticEventCtor = SyntheticTouchEvent;
							break;
						case ANIMATION_END:
						case ANIMATION_ITERATION:
						case ANIMATION_START:
							SyntheticEventCtor = SyntheticAnimationEvent;
							break;
						case TRANSITION_END:
							SyntheticEventCtor = SyntheticTransitionEvent;
							break;
						case "scroll":
						case "scrollend":
							SyntheticEventCtor = SyntheticUIEvent;
							break;
						case "wheel":
							SyntheticEventCtor = SyntheticWheelEvent;
							break;
						case "copy":
						case "cut":
						case "paste":
							SyntheticEventCtor = SyntheticClipboardEvent;
							break;
						case "gotpointercapture":
						case "lostpointercapture":
						case "pointercancel":
						case "pointerdown":
						case "pointermove":
						case "pointerout":
						case "pointerover":
						case "pointerup":
							SyntheticEventCtor = SyntheticPointerEvent;
							break;
						case "submit":
							SyntheticEventCtor = SyntheticSubmitEvent;
							break;
						case "toggle":
						case "beforetoggle": SyntheticEventCtor = SyntheticToggleEvent;
					}
					var inCapturePhase = 0 !== (eventSystemFlags & 4), accumulateTargetOnly = !inCapturePhase && ("scroll" === domEventName || "scrollend" === domEventName), reactEventName = inCapturePhase ? null !== reactName ? reactName + "Capture" : null : reactName;
					inCapturePhase = [];
					for (var instance = targetInst, lastHostComponent; null !== instance;) {
						var _instance = instance;
						lastHostComponent = _instance.stateNode;
						_instance = _instance.tag;
						5 !== _instance && 26 !== _instance && 27 !== _instance || null === lastHostComponent || null === reactEventName || (_instance = getListener(instance, reactEventName), null != _instance && inCapturePhase.push(createDispatchListener(instance, _instance, lastHostComponent)));
						if (accumulateTargetOnly) break;
						instance = instance.return;
					}
					0 < inCapturePhase.length && (reactName = new SyntheticEventCtor(reactName, reactEventType, null, nativeEvent, nativeEventTarget), dispatchQueue.push({
						event: reactName,
						listeners: inCapturePhase
					}));
				}
			}
			if (0 === (eventSystemFlags & 7)) {
				a: {
					SyntheticEventCtor = "mouseover" === domEventName || "pointerover" === domEventName;
					reactName = "mouseout" === domEventName || "pointerout" === domEventName;
					if (SyntheticEventCtor && nativeEvent !== currentReplayingEvent && (reactEventType = nativeEvent.relatedTarget || nativeEvent.fromElement) && (getClosestInstanceFromNode(reactEventType) || reactEventType[internalContainerInstanceKey])) break a;
					if (reactName || SyntheticEventCtor) {
						reactEventType = nativeEventTarget.window === nativeEventTarget ? nativeEventTarget : (SyntheticEventCtor = nativeEventTarget.ownerDocument) ? SyntheticEventCtor.defaultView || SyntheticEventCtor.parentWindow : window;
						if (reactName) {
							if (SyntheticEventCtor = nativeEvent.relatedTarget || nativeEvent.toElement, reactName = targetInst, SyntheticEventCtor = SyntheticEventCtor ? getClosestInstanceFromNode(SyntheticEventCtor) : null, null !== SyntheticEventCtor && (accumulateTargetOnly = getNearestMountedFiber(SyntheticEventCtor), inCapturePhase = SyntheticEventCtor.tag, SyntheticEventCtor !== accumulateTargetOnly || 5 !== inCapturePhase && 27 !== inCapturePhase && 6 !== inCapturePhase)) SyntheticEventCtor = null;
						} else reactName = null, SyntheticEventCtor = targetInst;
						if (reactName !== SyntheticEventCtor) {
							inCapturePhase = SyntheticMouseEvent;
							_instance = "onMouseLeave";
							reactEventName = "onMouseEnter";
							instance = "mouse";
							if ("pointerout" === domEventName || "pointerover" === domEventName) inCapturePhase = SyntheticPointerEvent, _instance = "onPointerLeave", reactEventName = "onPointerEnter", instance = "pointer";
							accumulateTargetOnly = null == reactName ? reactEventType : getNodeFromInstance(reactName);
							lastHostComponent = null == SyntheticEventCtor ? reactEventType : getNodeFromInstance(SyntheticEventCtor);
							reactEventType = new inCapturePhase(_instance, instance + "leave", reactName, nativeEvent, nativeEventTarget);
							reactEventType.target = accumulateTargetOnly;
							reactEventType.relatedTarget = lastHostComponent;
							_instance = null;
							getClosestInstanceFromNode(nativeEventTarget) === targetInst && (inCapturePhase = new inCapturePhase(reactEventName, instance + "enter", SyntheticEventCtor, nativeEvent, nativeEventTarget), inCapturePhase.target = lastHostComponent, inCapturePhase.relatedTarget = accumulateTargetOnly, _instance = inCapturePhase);
							accumulateTargetOnly = _instance;
							inCapturePhase = reactName && SyntheticEventCtor ? getLowestCommonAncestor(reactName, SyntheticEventCtor, getParent) : null;
							null !== reactName && accumulateEnterLeaveListenersForEvent(dispatchQueue, reactEventType, reactName, inCapturePhase, !1);
							null !== SyntheticEventCtor && null !== accumulateTargetOnly && accumulateEnterLeaveListenersForEvent(dispatchQueue, accumulateTargetOnly, SyntheticEventCtor, inCapturePhase, !0);
						}
					}
				}
				a: {
					reactName = targetInst ? getNodeFromInstance(targetInst) : window;
					SyntheticEventCtor = reactName.nodeName && reactName.nodeName.toLowerCase();
					if ("select" === SyntheticEventCtor || "input" === SyntheticEventCtor && "file" === reactName.type) var getTargetInstFunc = getTargetInstForChangeEvent;
					else if (isTextInputElement(reactName)) if (isInputEventSupported) getTargetInstFunc = getTargetInstForInputOrChangeEvent;
					else {
						getTargetInstFunc = getTargetInstForInputEventPolyfill;
						var handleEventFunc = handleEventsForInputEventPolyfill;
					}
					else SyntheticEventCtor = reactName.nodeName, !SyntheticEventCtor || "input" !== SyntheticEventCtor.toLowerCase() || "checkbox" !== reactName.type && "radio" !== reactName.type ? targetInst && isCustomElement(targetInst.elementType) && (getTargetInstFunc = getTargetInstForChangeEvent) : getTargetInstFunc = getTargetInstForClickEvent;
					if (getTargetInstFunc && (getTargetInstFunc = getTargetInstFunc(domEventName, targetInst))) {
						createAndAccumulateChangeEvent(dispatchQueue, getTargetInstFunc, nativeEvent, nativeEventTarget);
						break a;
					}
					handleEventFunc && handleEventFunc(domEventName, reactName, targetInst);
				}
				handleEventFunc = targetInst ? getNodeFromInstance(targetInst) : window;
				switch (domEventName) {
					case "focusin":
						if (isTextInputElement(handleEventFunc) || "true" === handleEventFunc.contentEditable) activeElement = handleEventFunc, activeElementInst = targetInst, lastSelection = null;
						break;
					case "focusout":
						lastSelection = activeElementInst = activeElement = null;
						break;
					case "mousedown":
						mouseDown = !0;
						break;
					case "contextmenu":
					case "mouseup":
					case "dragend":
						mouseDown = !1;
						constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget);
						break;
					case "selectionchange": if (skipSelectionChangeEvent) break;
					case "keydown":
					case "keyup": constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget);
				}
				var fallbackData;
				if (canUseCompositionEvent) b: {
					switch (domEventName) {
						case "compositionstart":
							var eventType = "onCompositionStart";
							break b;
						case "compositionend":
							eventType = "onCompositionEnd";
							break b;
						case "compositionupdate":
							eventType = "onCompositionUpdate";
							break b;
					}
					eventType = void 0;
				}
				else isComposing ? isFallbackCompositionEnd(domEventName, nativeEvent) && (eventType = "onCompositionEnd") : "keydown" === domEventName && 229 === nativeEvent.keyCode && (eventType = "onCompositionStart");
				eventType && (useFallbackCompositionData && "ko" !== nativeEvent.locale && (isComposing || "onCompositionStart" !== eventType ? "onCompositionEnd" === eventType && isComposing && (fallbackData = getData()) : (root = nativeEventTarget, startText = "value" in root ? root.value : root.textContent, isComposing = !0)), handleEventFunc = accumulateTwoPhaseListeners(targetInst, eventType), 0 < handleEventFunc.length && (eventType = new SyntheticCompositionEvent(eventType, domEventName, null, nativeEvent, nativeEventTarget), dispatchQueue.push({
					event: eventType,
					listeners: handleEventFunc
				}), fallbackData ? eventType.data = fallbackData : (fallbackData = getDataFromCustomEvent(nativeEvent), null !== fallbackData && (eventType.data = fallbackData))));
				if (fallbackData = canUseTextInputEvent ? getNativeBeforeInputChars(domEventName, nativeEvent) : getFallbackBeforeInputChars(domEventName, nativeEvent)) eventType = accumulateTwoPhaseListeners(targetInst, "onBeforeInput"), 0 < eventType.length && (handleEventFunc = new SyntheticCompositionEvent("onBeforeInput", "beforeinput", null, nativeEvent, nativeEventTarget), dispatchQueue.push({
					event: handleEventFunc,
					listeners: eventType
				}), handleEventFunc.data = fallbackData);
				extractEvents$1(dispatchQueue, domEventName, targetInst, nativeEvent, nativeEventTarget);
			}
			processDispatchQueue(dispatchQueue, eventSystemFlags);
		});
	}
	function createDispatchListener(instance, listener, currentTarget) {
		return {
			instance,
			listener,
			currentTarget
		};
	}
	function accumulateTwoPhaseListeners(targetFiber, reactName) {
		for (var captureName = reactName + "Capture", listeners = []; null !== targetFiber;) {
			var _instance2 = targetFiber, stateNode = _instance2.stateNode;
			_instance2 = _instance2.tag;
			5 !== _instance2 && 26 !== _instance2 && 27 !== _instance2 || null === stateNode || (_instance2 = getListener(targetFiber, captureName), null != _instance2 && listeners.unshift(createDispatchListener(targetFiber, _instance2, stateNode)), _instance2 = getListener(targetFiber, reactName), null != _instance2 && listeners.push(createDispatchListener(targetFiber, _instance2, stateNode)));
			if (3 === targetFiber.tag) return listeners;
			targetFiber = targetFiber.return;
		}
		return [];
	}
	function getParent(inst) {
		if (null === inst) return null;
		do
			inst = inst.return;
		while (inst && 5 !== inst.tag && 27 !== inst.tag);
		return inst ? inst : null;
	}
	function accumulateEnterLeaveListenersForEvent(dispatchQueue, event, target, common, inCapturePhase) {
		for (var registrationName = event._reactName, listeners = []; null !== target && target !== common;) {
			var _instance3 = target, alternate = _instance3.alternate, stateNode = _instance3.stateNode;
			_instance3 = _instance3.tag;
			if (null !== alternate && alternate === common) break;
			5 !== _instance3 && 26 !== _instance3 && 27 !== _instance3 || null === stateNode || (alternate = stateNode, inCapturePhase ? (stateNode = getListener(target, registrationName), null != stateNode && listeners.unshift(createDispatchListener(target, stateNode, alternate))) : inCapturePhase || (stateNode = getListener(target, registrationName), null != stateNode && listeners.push(createDispatchListener(target, stateNode, alternate))));
			target = target.return;
		}
		0 !== listeners.length && dispatchQueue.push({
			event,
			listeners
		});
	}
	var NORMALIZE_NEWLINES_REGEX = /\r\n?/g;
	var NORMALIZE_NULL_AND_REPLACEMENT_REGEX = /\u0000|\uFFFD/g;
	function normalizeMarkupForTextOrAttribute(markup) {
		return ("string" === typeof markup ? markup : "" + markup).replace(NORMALIZE_NEWLINES_REGEX, "\n").replace(NORMALIZE_NULL_AND_REPLACEMENT_REGEX, "");
	}
	function checkForUnmatchedText(serverText, clientText) {
		clientText = normalizeMarkupForTextOrAttribute(clientText);
		return normalizeMarkupForTextOrAttribute(serverText) === clientText ? !0 : !1;
	}
	function setProp(domElement, tag, key, value, props, prevValue) {
		switch (key) {
			case "children":
				if ("string" === typeof value) "body" === tag || "textarea" === tag && "" === value || setTextContent(domElement, value);
				else if ("number" === typeof value || "bigint" === typeof value) "body" !== tag && setTextContent(domElement, "" + value);
				else return;
				break;
			case "className":
				setValueForKnownAttribute(domElement, "class", value);
				break;
			case "tabIndex":
				setValueForKnownAttribute(domElement, "tabindex", value);
				break;
			case "dir":
			case "role":
			case "viewBox":
			case "width":
			case "height":
				setValueForKnownAttribute(domElement, key, value);
				break;
			case "style":
				setValueForStyles(domElement, value, prevValue);
				return;
			case "data": if ("object" !== tag) {
				setValueForKnownAttribute(domElement, "data", value);
				break;
			}
			case "src":
			case "href":
				if ("" === value && ("a" !== tag || "href" !== key)) {
					domElement.removeAttribute(key);
					break;
				}
				if (null == value || "function" === typeof value || "symbol" === typeof value || "boolean" === typeof value) {
					domElement.removeAttribute(key);
					break;
				}
				value = sanitizeURL(value);
				domElement.setAttribute(key, value);
				break;
			case "action":
			case "formAction":
				if ("function" === typeof value) {
					domElement.setAttribute(key, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
					break;
				} else "function" === typeof prevValue && ("formAction" === key ? ("input" !== tag && setProp(domElement, tag, "name", props.name, props, null), setProp(domElement, tag, "formEncType", props.formEncType, props, null), setProp(domElement, tag, "formMethod", props.formMethod, props, null), setProp(domElement, tag, "formTarget", props.formTarget, props, null)) : (setProp(domElement, tag, "encType", props.encType, props, null), setProp(domElement, tag, "method", props.method, props, null), setProp(domElement, tag, "target", props.target, props, null)));
				if (null == value || "symbol" === typeof value || "boolean" === typeof value) {
					domElement.removeAttribute(key);
					break;
				}
				value = sanitizeURL(value);
				domElement.setAttribute(key, value);
				break;
			case "onClick":
				null != value && (domElement.onclick = noop$1);
				return;
			case "onScroll":
				null != value && listenToNonDelegatedEvent("scroll", domElement);
				return;
			case "onScrollEnd":
				null != value && listenToNonDelegatedEvent("scrollend", domElement);
				return;
			case "dangerouslySetInnerHTML":
				if (null != value) {
					if ("object" !== typeof value || !("__html" in value)) throw Error(formatProdErrorMessage(61));
					key = value.__html;
					if (null != key) {
						if (null != props.children) throw Error(formatProdErrorMessage(60));
						(null != prevValue ? prevValue.__html : void 0) !== key && (domElement.innerHTML = key);
					}
				}
				break;
			case "multiple":
				domElement.multiple = value && "function" !== typeof value && "symbol" !== typeof value;
				break;
			case "muted":
				domElement.muted = value && "function" !== typeof value && "symbol" !== typeof value;
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "defaultValue":
			case "defaultChecked":
			case "innerHTML":
			case "ref": break;
			case "autoFocus": break;
			case "xlinkHref":
				if (null == value || "function" === typeof value || "boolean" === typeof value || "symbol" === typeof value) {
					domElement.removeAttribute("xlink:href");
					break;
				}
				key = sanitizeURL(value);
				domElement.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", key);
				break;
			case "contentEditable":
			case "spellCheck":
			case "draggable":
			case "value":
			case "autoReverse":
			case "externalResourcesRequired":
			case "focusable":
			case "preserveAlpha":
				null != value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "inert":
			case "allowFullScreen":
			case "async":
			case "autoPlay":
			case "controls":
			case "credentialless":
			case "default":
			case "defer":
			case "disabled":
			case "disablePictureInPicture":
			case "disableRemotePlayback":
			case "formNoValidate":
			case "hidden":
			case "loop":
			case "noModule":
			case "noValidate":
			case "open":
			case "playsInline":
			case "readOnly":
			case "required":
			case "reversed":
			case "scoped":
			case "seamless":
			case "itemScope":
				value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, "") : domElement.removeAttribute(key);
				break;
			case "capture":
			case "download":
				!0 === value ? domElement.setAttribute(key, "") : !1 !== value && null != value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "cols":
			case "rows":
			case "size":
			case "span":
				null != value && "function" !== typeof value && "symbol" !== typeof value && !isNaN(value) && 1 <= value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "rowSpan":
			case "start":
				null == value || "function" === typeof value || "symbol" === typeof value || isNaN(value) ? domElement.removeAttribute(key) : domElement.setAttribute(key, value);
				break;
			case "popover":
				listenToNonDelegatedEvent("beforetoggle", domElement);
				listenToNonDelegatedEvent("toggle", domElement);
				setValueForAttribute(domElement, "popover", value);
				break;
			case "xlinkActuate":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:actuate", value);
				break;
			case "xlinkArcrole":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:arcrole", value);
				break;
			case "xlinkRole":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:role", value);
				break;
			case "xlinkShow":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:show", value);
				break;
			case "xlinkTitle":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:title", value);
				break;
			case "xlinkType":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:type", value);
				break;
			case "xmlBase":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:base", value);
				break;
			case "xmlLang":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:lang", value);
				break;
			case "xmlSpace":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:space", value);
				break;
			case "is":
				setValueForAttribute(domElement, "is", value);
				break;
			case "innerText":
			case "textContent": return;
			default: if (!(2 < key.length) || "o" !== key[0] && "O" !== key[0] || "n" !== key[1] && "N" !== key[1]) key = aliases.get(key) || key, setValueForAttribute(domElement, key, value);
			else return;
		}
		viewTransitionMutationContext = !0;
	}
	function setPropOnCustomElement(domElement, tag, key, value, props, prevValue) {
		switch (key) {
			case "style":
				setValueForStyles(domElement, value, prevValue);
				return;
			case "dangerouslySetInnerHTML":
				if (null != value) {
					if ("object" !== typeof value || !("__html" in value)) throw Error(formatProdErrorMessage(61));
					key = value.__html;
					if (null != key) {
						if (null != props.children) throw Error(formatProdErrorMessage(60));
						(null != prevValue ? prevValue.__html : void 0) !== key && (domElement.innerHTML = key);
					}
				}
				break;
			case "children":
				if ("string" === typeof value) setTextContent(domElement, value);
				else if ("number" === typeof value || "bigint" === typeof value) setTextContent(domElement, "" + value);
				else return;
				break;
			case "onScroll":
				null != value && listenToNonDelegatedEvent("scroll", domElement);
				return;
			case "onScrollEnd":
				null != value && listenToNonDelegatedEvent("scrollend", domElement);
				return;
			case "onClick":
				null != value && (domElement.onclick = noop$1);
				return;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "innerHTML":
			case "ref": return;
			case "innerText":
			case "textContent": return;
			default:
				if (!registrationNameDependencies.hasOwnProperty(key)) a: {
					if ("o" === key[0] && "n" === key[1] && (props = key.endsWith("Capture"), prevValue = key.slice(2, props ? key.length - 7 : void 0), tag = domElement[internalPropsKey] || null, tag = null != tag ? tag[key] : null, "function" === typeof tag && domElement.removeEventListener(prevValue, tag, props), "function" === typeof value)) {
						"function" !== typeof tag && null !== tag && (key in domElement ? domElement[key] = null : domElement.hasAttribute(key) && domElement.removeAttribute(key));
						domElement.addEventListener(prevValue, value, props);
						break a;
					}
					viewTransitionMutationContext = !0;
					key in domElement ? domElement[key] = value : !0 === value ? domElement.setAttribute(key, "") : setValueForAttribute(domElement, key, value);
				}
				return;
		}
		viewTransitionMutationContext = !0;
	}
	function setInitialProperties(domElement, tag, props) {
		switch (tag) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "img":
				listenToNonDelegatedEvent("error", domElement);
				listenToNonDelegatedEvent("load", domElement);
				var hasSrc = !1, hasSrcSet = !1, propKey;
				for (propKey in props) if (props.hasOwnProperty(propKey)) {
					var propValue = props[propKey];
					if (null != propValue) switch (propKey) {
						case "src":
							hasSrc = !0;
							break;
						case "srcSet":
							hasSrcSet = !0;
							break;
						case "children":
						case "dangerouslySetInnerHTML": throw Error(formatProdErrorMessage(137, tag));
						default: setProp(domElement, tag, propKey, propValue, props, null);
					}
				}
				hasSrcSet && setProp(domElement, tag, "srcSet", props.srcSet, props, null);
				hasSrc && setProp(domElement, tag, "src", props.src, props, null);
				return;
			case "input":
				listenToNonDelegatedEvent("invalid", domElement);
				var defaultValue = propKey = propValue = hasSrcSet = null, checked = null, defaultChecked = null;
				for (hasSrc in props) if (props.hasOwnProperty(hasSrc)) {
					var propValue$204 = props[hasSrc];
					if (null != propValue$204) switch (hasSrc) {
						case "name":
							hasSrcSet = propValue$204;
							break;
						case "type":
							propValue = propValue$204;
							break;
						case "checked":
							checked = propValue$204;
							break;
						case "defaultChecked":
							defaultChecked = propValue$204;
							break;
						case "value":
							propKey = propValue$204;
							break;
						case "defaultValue":
							defaultValue = propValue$204;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (null != propValue$204) throw Error(formatProdErrorMessage(137, tag));
							break;
						default: setProp(domElement, tag, hasSrc, propValue$204, props, null);
					}
				}
				initInput(domElement, propKey, defaultValue, checked, defaultChecked, propValue, hasSrcSet, !1);
				return;
			case "select":
				listenToNonDelegatedEvent("invalid", domElement);
				hasSrc = propValue = propKey = null;
				for (hasSrcSet in props) if (props.hasOwnProperty(hasSrcSet) && (defaultValue = props[hasSrcSet], null != defaultValue)) switch (hasSrcSet) {
					case "value":
						propKey = defaultValue;
						break;
					case "defaultValue":
						propValue = defaultValue;
						break;
					case "multiple": hasSrc = defaultValue;
					default: setProp(domElement, tag, hasSrcSet, defaultValue, props, null);
				}
				tag = propKey;
				props = propValue;
				domElement.multiple = !!hasSrc;
				null != tag ? updateOptions(domElement, !!hasSrc, tag, !1) : null != props && updateOptions(domElement, !!hasSrc, props, !0);
				return;
			case "textarea":
				listenToNonDelegatedEvent("invalid", domElement);
				propKey = hasSrcSet = hasSrc = null;
				for (propValue in props) if (props.hasOwnProperty(propValue) && (defaultValue = props[propValue], null != defaultValue)) switch (propValue) {
					case "value":
						hasSrc = defaultValue;
						break;
					case "defaultValue":
						hasSrcSet = defaultValue;
						break;
					case "children":
						propKey = defaultValue;
						break;
					case "dangerouslySetInnerHTML":
						if (null != defaultValue) throw Error(formatProdErrorMessage(91));
						break;
					default: setProp(domElement, tag, propValue, defaultValue, props, null);
				}
				initTextarea(domElement, hasSrc, hasSrcSet, propKey);
				return;
			case "option":
				for (checked in props) if (props.hasOwnProperty(checked) && (hasSrc = props[checked], null != hasSrc)) switch (checked) {
					case "selected":
						domElement.selected = hasSrc && "function" !== typeof hasSrc && "symbol" !== typeof hasSrc;
						break;
					default: setProp(domElement, tag, checked, hasSrc, props, null);
				}
				return;
			case "dialog":
				listenToNonDelegatedEvent("beforetoggle", domElement);
				listenToNonDelegatedEvent("toggle", domElement);
				listenToNonDelegatedEvent("cancel", domElement);
				listenToNonDelegatedEvent("close", domElement);
				break;
			case "iframe":
			case "object":
				listenToNonDelegatedEvent("load", domElement);
				break;
			case "video":
			case "audio":
				for (hasSrc = 0; hasSrc < mediaEventTypes.length; hasSrc++) listenToNonDelegatedEvent(mediaEventTypes[hasSrc], domElement);
				break;
			case "image":
				listenToNonDelegatedEvent("error", domElement);
				listenToNonDelegatedEvent("load", domElement);
				break;
			case "details":
				listenToNonDelegatedEvent("toggle", domElement);
				break;
			case "embed":
			case "source":
			case "link": listenToNonDelegatedEvent("error", domElement), listenToNonDelegatedEvent("load", domElement);
			case "area":
			case "base":
			case "br":
			case "col":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "track":
			case "wbr":
			case "menuitem":
				for (defaultChecked in props) if (props.hasOwnProperty(defaultChecked) && (hasSrc = props[defaultChecked], null != hasSrc)) switch (defaultChecked) {
					case "children":
					case "dangerouslySetInnerHTML": throw Error(formatProdErrorMessage(137, tag));
					default: setProp(domElement, tag, defaultChecked, hasSrc, props, null);
				}
				return;
			default: if (isCustomElement(tag)) {
				for (propValue$204 in props) props.hasOwnProperty(propValue$204) && (hasSrc = props[propValue$204], void 0 !== hasSrc && setPropOnCustomElement(domElement, tag, propValue$204, hasSrc, props, void 0));
				return;
			}
		}
		for (defaultValue in props) props.hasOwnProperty(defaultValue) && (hasSrc = props[defaultValue], null != hasSrc && setProp(domElement, tag, defaultValue, hasSrc, props, null));
	}
	var emptyProps = {};
	function updateProperties(domElement, tag, lastProps, nextProps) {
		switch (tag) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "input":
				var name = null, type = null, value = null, defaultValue = null, lastDefaultValue = null, checked = null, defaultChecked = null;
				for (propKey in lastProps) {
					var lastProp = lastProps[propKey];
					if (lastProps.hasOwnProperty(propKey) && null != lastProp) switch (propKey) {
						case "checked": break;
						case "value": break;
						case "defaultValue": lastDefaultValue = lastProp;
						default: nextProps.hasOwnProperty(propKey) || setProp(domElement, tag, propKey, null, nextProps, lastProp);
					}
				}
				for (var propKey$221 in nextProps) {
					var propKey = nextProps[propKey$221];
					lastProp = lastProps[propKey$221];
					if (nextProps.hasOwnProperty(propKey$221) && (null != propKey || null != lastProp)) switch (propKey$221) {
						case "type":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							type = propKey;
							break;
						case "name":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							name = propKey;
							break;
						case "checked":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							checked = propKey;
							break;
						case "defaultChecked":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							defaultChecked = propKey;
							break;
						case "value":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							value = propKey;
							break;
						case "defaultValue":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							defaultValue = propKey;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (null != propKey) throw Error(formatProdErrorMessage(137, tag));
							break;
						default: propKey !== lastProp && setProp(domElement, tag, propKey$221, propKey, nextProps, lastProp);
					}
				}
				updateInput(domElement, value, defaultValue, lastDefaultValue, checked, defaultChecked, type, name);
				return;
			case "select":
				propKey = value = defaultValue = propKey$221 = null;
				for (type in lastProps) if (lastDefaultValue = lastProps[type], lastProps.hasOwnProperty(type) && null != lastDefaultValue) switch (type) {
					case "value": break;
					case "multiple": propKey = lastDefaultValue;
					default: nextProps.hasOwnProperty(type) || setProp(domElement, tag, type, null, nextProps, lastDefaultValue);
				}
				for (name in nextProps) if (type = nextProps[name], lastDefaultValue = lastProps[name], nextProps.hasOwnProperty(name) && (null != type || null != lastDefaultValue)) switch (name) {
					case "value":
						type !== lastDefaultValue && (viewTransitionMutationContext = !0);
						propKey$221 = type;
						break;
					case "defaultValue":
						type !== lastDefaultValue && (viewTransitionMutationContext = !0);
						defaultValue = type;
						break;
					case "multiple": type !== lastDefaultValue && (viewTransitionMutationContext = !0), value = type;
					default: type !== lastDefaultValue && setProp(domElement, tag, name, type, nextProps, lastDefaultValue);
				}
				tag = defaultValue;
				lastProps = value;
				nextProps = propKey;
				null != propKey$221 ? updateOptions(domElement, !!lastProps, propKey$221, !1) : !!nextProps !== !!lastProps && (null != tag ? updateOptions(domElement, !!lastProps, tag, !0) : updateOptions(domElement, !!lastProps, lastProps ? [] : "", !1));
				return;
			case "textarea":
				propKey = propKey$221 = null;
				for (defaultValue in lastProps) if (name = lastProps[defaultValue], lastProps.hasOwnProperty(defaultValue) && null != name && !nextProps.hasOwnProperty(defaultValue)) switch (defaultValue) {
					case "value": break;
					case "children": break;
					default: setProp(domElement, tag, defaultValue, null, nextProps, name);
				}
				for (value in nextProps) if (name = nextProps[value], type = lastProps[value], nextProps.hasOwnProperty(value) && (null != name || null != type)) switch (value) {
					case "value":
						name !== type && (viewTransitionMutationContext = !0);
						propKey$221 = name;
						break;
					case "defaultValue":
						name !== type && (viewTransitionMutationContext = !0);
						propKey = name;
						break;
					case "children": break;
					case "dangerouslySetInnerHTML":
						if (null != name) throw Error(formatProdErrorMessage(91));
						break;
					default: name !== type && setProp(domElement, tag, value, name, nextProps, type);
				}
				updateTextarea(domElement, propKey$221, propKey);
				return;
			case "option":
				for (var propKey$237 in lastProps) if (propKey$221 = lastProps[propKey$237], lastProps.hasOwnProperty(propKey$237) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$237)) switch (propKey$237) {
					case "selected":
						domElement.selected = !1;
						break;
					default: setProp(domElement, tag, propKey$237, null, nextProps, propKey$221);
				}
				for (lastDefaultValue in nextProps) if (propKey$221 = nextProps[lastDefaultValue], propKey = lastProps[lastDefaultValue], nextProps.hasOwnProperty(lastDefaultValue) && propKey$221 !== propKey && (null != propKey$221 || null != propKey)) switch (lastDefaultValue) {
					case "selected":
						propKey$221 !== propKey && (viewTransitionMutationContext = !0);
						domElement.selected = propKey$221 && "function" !== typeof propKey$221 && "symbol" !== typeof propKey$221;
						break;
					default: setProp(domElement, tag, lastDefaultValue, propKey$221, nextProps, propKey);
				}
				return;
			case "img":
			case "link":
			case "area":
			case "base":
			case "br":
			case "col":
			case "embed":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "source":
			case "track":
			case "wbr":
			case "menuitem":
				for (var propKey$242 in lastProps) propKey$221 = lastProps[propKey$242], lastProps.hasOwnProperty(propKey$242) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$242) && setProp(domElement, tag, propKey$242, null, nextProps, propKey$221);
				for (checked in nextProps) if (propKey$221 = nextProps[checked], propKey = lastProps[checked], nextProps.hasOwnProperty(checked) && propKey$221 !== propKey && (null != propKey$221 || null != propKey)) switch (checked) {
					case "children":
					case "dangerouslySetInnerHTML":
						if (null != propKey$221) throw Error(formatProdErrorMessage(137, tag));
						break;
					default: setProp(domElement, tag, checked, propKey$221, nextProps, propKey);
				}
				return;
			default: if (isCustomElement(tag)) {
				for (var propKey$247 in lastProps) propKey$221 = lastProps[propKey$247], lastProps.hasOwnProperty(propKey$247) && void 0 !== propKey$221 && !nextProps.hasOwnProperty(propKey$247) && setPropOnCustomElement(domElement, tag, propKey$247, void 0, nextProps, propKey$221);
				for (defaultChecked in nextProps) propKey$221 = nextProps[defaultChecked], propKey = lastProps[defaultChecked], !nextProps.hasOwnProperty(defaultChecked) || propKey$221 === propKey || void 0 === propKey$221 && void 0 === propKey || setPropOnCustomElement(domElement, tag, defaultChecked, propKey$221, nextProps, propKey);
				return;
			}
		}
		for (var propKey$252 in lastProps) propKey$221 = lastProps[propKey$252], lastProps.hasOwnProperty(propKey$252) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$252) && setProp(domElement, tag, propKey$252, null, nextProps, propKey$221);
		for (lastProp in nextProps) propKey$221 = nextProps[lastProp], propKey = lastProps[lastProp], !nextProps.hasOwnProperty(lastProp) || propKey$221 === propKey || null == propKey$221 && null == propKey || setProp(domElement, tag, lastProp, propKey$221, nextProps, propKey);
	}
	function isLikelyStaticResource(initiatorType) {
		switch (initiatorType) {
			case "css":
			case "script":
			case "font":
			case "img":
			case "image":
			case "input":
			case "link": return !0;
			default: return !1;
		}
	}
	function estimateBandwidth() {
		if ("function" === typeof performance.getEntriesByType) {
			for (var count = 0, bits = 0, resourceEntries = performance.getEntriesByType("resource"), i = 0; i < resourceEntries.length; i++) {
				var entry = resourceEntries[i], transferSize = entry.transferSize, initiatorType = entry.initiatorType, duration = entry.duration;
				if (transferSize && duration && isLikelyStaticResource(initiatorType)) {
					initiatorType = 0;
					duration = entry.responseEnd;
					for (i += 1; i < resourceEntries.length; i++) {
						var overlapEntry = resourceEntries[i], overlapStartTime = overlapEntry.startTime;
						if (overlapStartTime > duration) break;
						var overlapTransferSize = overlapEntry.transferSize, overlapInitiatorType = overlapEntry.initiatorType;
						overlapTransferSize && isLikelyStaticResource(overlapInitiatorType) && (overlapEntry = overlapEntry.responseEnd, initiatorType += overlapTransferSize * (overlapEntry < duration ? 1 : (duration - overlapStartTime) / (overlapEntry - overlapStartTime)));
					}
					--i;
					bits += 8 * (transferSize + initiatorType) / (entry.duration / 1e3);
					count++;
					if (10 < count) break;
				}
			}
			if (0 < count) return bits / count / 1e6;
		}
		return navigator.connection && (count = navigator.connection.downlink, "number" === typeof count) ? count : 5;
	}
	var eventsEnabled = null;
	var selectionInformation = null;
	function getOwnerDocumentFromRootContainer(rootContainerElement) {
		return 9 === rootContainerElement.nodeType ? rootContainerElement : rootContainerElement.ownerDocument;
	}
	function getOwnHostContext(namespaceURI) {
		switch (namespaceURI) {
			case "http://www.w3.org/2000/svg": return 1;
			case "http://www.w3.org/1998/Math/MathML": return 2;
			default: return 0;
		}
	}
	function getChildHostContextProd(parentNamespace, type) {
		if (0 === parentNamespace) switch (type) {
			case "svg": return 1;
			case "math": return 2;
			default: return 0;
		}
		return 1 === parentNamespace && "foreignObject" === type ? 0 : parentNamespace;
	}
	function createHoistableInstance(type, props, rootContainerInstance, internalInstanceHandle) {
		rootContainerInstance = getOwnerDocumentFromRootContainer(rootContainerInstance).createElement(type);
		rootContainerInstance[internalInstanceKey] = internalInstanceHandle;
		rootContainerInstance[internalPropsKey] = props;
		setInitialProperties(rootContainerInstance, type, props);
		markNodeAsHoistable(rootContainerInstance);
		return rootContainerInstance;
	}
	function shouldSetTextContent(type, props) {
		return "textarea" === type || "noscript" === type || "string" === typeof props.children || "number" === typeof props.children || "bigint" === typeof props.children || "object" === typeof props.dangerouslySetInnerHTML && null !== props.dangerouslySetInnerHTML && null != props.dangerouslySetInnerHTML.__html;
	}
	var currentPopstateTransitionEvent = null;
	function shouldAttemptEagerTransition() {
		var event = window.event;
		if (event && "popstate" === event.type) {
			if (event === currentPopstateTransitionEvent) return !1;
			currentPopstateTransitionEvent = event;
			return !0;
		}
		currentPopstateTransitionEvent = null;
		return !1;
	}
	var scheduleTimeout = "function" === typeof setTimeout ? setTimeout : void 0;
	var cancelTimeout = "function" === typeof clearTimeout ? clearTimeout : void 0;
	var localPromise = "function" === typeof Promise ? Promise : void 0;
	var localRequestAnimationFrame = "function" === typeof requestAnimationFrame ? requestAnimationFrame : scheduleTimeout;
	var scheduleMicrotask = "function" === typeof queueMicrotask ? queueMicrotask : "undefined" !== typeof localPromise ? function(callback) {
		return localPromise.resolve(null).then(callback).catch(handleErrorInNextTick);
	} : scheduleTimeout;
	function handleErrorInNextTick(error) {
		setTimeout(function() {
			throw error;
		});
	}
	function isSingletonScope(type) {
		return "head" === type;
	}
	function clearHydrationBoundary(parentInstance, hydrationInstance) {
		var node = hydrationInstance, depth = 0;
		do {
			var nextNode = node.nextSibling;
			parentInstance.removeChild(node);
			if (nextNode && 8 === nextNode.nodeType) if (node = nextNode.data, "/$" === node || "/&" === node) {
				if (0 === depth) {
					parentInstance.removeChild(nextNode);
					retryIfBlockedOn(hydrationInstance);
					return;
				}
				depth--;
			} else if ("$" === node || "$?" === node || "$~" === node || "$!" === node || "&" === node) depth++;
			else if ("html" === node) clearSingletonPreambleContribution(parentInstance.ownerDocument.documentElement);
			else if ("head" === node) {
				node = parentInstance.ownerDocument.head;
				clearSingletonPreambleContribution(node);
				for (var node$jscomp$0 = node.firstChild; node$jscomp$0;) {
					var nextNode$jscomp$0 = node$jscomp$0.nextSibling, nodeName = node$jscomp$0.nodeName;
					node$jscomp$0[internalHoistableMarker] || "SCRIPT" === nodeName || "STYLE" === nodeName || "LINK" === nodeName && "stylesheet" === node$jscomp$0.rel.toLowerCase() || node.removeChild(node$jscomp$0);
					node$jscomp$0 = nextNode$jscomp$0;
				}
			} else "body" === node && clearSingletonPreambleContribution(parentInstance.ownerDocument.body);
			node = nextNode;
		} while (node);
		retryIfBlockedOn(hydrationInstance);
	}
	function hideOrUnhideDehydratedBoundary(suspenseInstance, isHidden) {
		var node = suspenseInstance;
		suspenseInstance = 0;
		do {
			var nextNode = node.nextSibling;
			1 === node.nodeType ? isHidden ? (node._stashedDisplay = node.style.display, node.style.display = "none") : (node.style.display = node._stashedDisplay || "", "" === node.getAttribute("style") && node.removeAttribute("style")) : 3 === node.nodeType && (isHidden ? (node._stashedText = node.nodeValue, node.nodeValue = "") : node.nodeValue = node._stashedText || "");
			if (nextNode && 8 === nextNode.nodeType) if (node = nextNode.data, "/$" === node) if (0 === suspenseInstance) break;
			else suspenseInstance--;
			else "$" !== node && "$?" !== node && "$~" !== node && "$!" !== node || suspenseInstance++;
			node = nextNode;
		} while (node);
	}
	function applyViewTransitionName(instance, name, className) {
		name = CSS.escape(name) !== name ? "r-" + btoa(name).replace(/=/g, "") : name;
		instance.style.viewTransitionName = name;
		null != className && (instance.style.viewTransitionClass = className);
		className = getComputedStyle(instance);
		if ("inline" === className.display) {
			name = instance.getClientRects();
			if (1 === name.length) var JSCompiler_inline_result = 1;
			else for (var i = JSCompiler_inline_result = 0; i < name.length; i++) {
				var rect = name[i];
				0 < rect.width && 0 < rect.height && JSCompiler_inline_result++;
			}
			1 === JSCompiler_inline_result && (instance = instance.style, instance.display = 1 === name.length ? "inline-block" : "block", instance.marginTop = "-" + className.paddingTop, instance.marginBottom = "-" + className.paddingBottom);
		}
	}
	function restoreViewTransitionName(instance, props) {
		instance = instance.style;
		props = props.style;
		var viewTransitionName = null != props ? props.hasOwnProperty("viewTransitionName") ? props.viewTransitionName : props.hasOwnProperty("view-transition-name") ? props["view-transition-name"] : null : null;
		instance.viewTransitionName = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : ("" + viewTransitionName).trim();
		viewTransitionName = null != props ? props.hasOwnProperty("viewTransitionClass") ? props.viewTransitionClass : props.hasOwnProperty("view-transition-class") ? props["view-transition-class"] : null : null;
		instance.viewTransitionClass = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : ("" + viewTransitionName).trim();
		"inline-block" === instance.display && (null == props ? instance.display = instance.margin = "" : (viewTransitionName = props.display, instance.display = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : viewTransitionName, viewTransitionName = props.margin, null != viewTransitionName ? instance.margin = viewTransitionName : (viewTransitionName = props.hasOwnProperty("marginTop") ? props.marginTop : props["margin-top"], instance.marginTop = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : viewTransitionName, props = props.hasOwnProperty("marginBottom") ? props.marginBottom : props["margin-bottom"], instance.marginBottom = null == props || "boolean" === typeof props ? "" : props)));
	}
	function createMeasurement(rect, computedStyle, element) {
		element = element.ownerDocument.defaultView;
		return {
			rect,
			abs: "absolute" === computedStyle.position || "fixed" === computedStyle.position,
			clip: "none" !== computedStyle.clipPath || "visible" !== computedStyle.overflow || "none" !== computedStyle.filter || "none" !== computedStyle.mask || "none" !== computedStyle.mask || "0px" !== computedStyle.borderRadius,
			view: 0 <= rect.bottom && 0 <= rect.right && rect.top <= element.innerHeight && rect.left <= element.innerWidth
		};
	}
	function measureInstance(instance) {
		return createMeasurement(instance.getBoundingClientRect(), getComputedStyle(instance), instance);
	}
	function measureClonedInstance(instance) {
		var measuredRect = instance.getBoundingClientRect();
		measuredRect = new DOMRect(measuredRect.x + 2e4, measuredRect.y + 2e4, measuredRect.width, measuredRect.height);
		var computedStyle = getComputedStyle(instance);
		return createMeasurement(measuredRect, computedStyle, instance);
	}
	function forceLayout(ownerDocument) {
		return ownerDocument.documentElement.clientHeight;
	}
	function waitForImageToLoad(resolve) {
		this.addEventListener("load", resolve);
		this.addEventListener("error", resolve);
	}
	function startViewTransition(suspendedState, rootContainer, transitionTypes, mutationCallback, layoutCallback, afterMutationCallback, spawnedWorkCallback, passiveCallback, errorCallback) {
		var ownerDocument = 9 === rootContainer.nodeType ? rootContainer : rootContainer.ownerDocument;
		try {
			var transition = ownerDocument.startViewTransition({
				update: function() {
					var ownerWindow = ownerDocument.defaultView, pendingNavigation = ownerWindow.navigation && ownerWindow.navigation.transition, previousFontLoadingStatus = ownerDocument.fonts.status;
					mutationCallback();
					var blockingPromises = [];
					"loaded" === previousFontLoadingStatus && (forceLayout(ownerDocument), "loading" === ownerDocument.fonts.status && blockingPromises.push(ownerDocument.fonts.ready));
					previousFontLoadingStatus = blockingPromises.length;
					if (null !== suspendedState) for (var suspenseyImages = suspendedState.suspenseyImages, imgBytes = 0, i = 0; i < suspenseyImages.length; i++) {
						var suspenseyImage = suspenseyImages[i];
						if (!suspenseyImage.complete) {
							var rect = suspenseyImage.getBoundingClientRect();
							if (0 < rect.bottom && 0 < rect.right && rect.top < ownerWindow.innerHeight && rect.left < ownerWindow.innerWidth) {
								imgBytes += estimateImageBytes(suspenseyImage);
								if (imgBytes > estimatedBytesWithinLimit) {
									blockingPromises.length = previousFontLoadingStatus;
									break;
								}
								suspenseyImage = new Promise(waitForImageToLoad.bind(suspenseyImage));
								blockingPromises.push(suspenseyImage);
							}
						}
					}
					if (0 < blockingPromises.length) return ownerWindow = Promise.race([Promise.all(blockingPromises), new Promise(function(resolve) {
						return setTimeout(resolve, 500);
					})]).then(layoutCallback, layoutCallback), (pendingNavigation ? Promise.allSettled([pendingNavigation.finished, ownerWindow]) : ownerWindow).then(afterMutationCallback, afterMutationCallback);
					layoutCallback();
					if (pendingNavigation) return pendingNavigation.finished.then(afterMutationCallback, afterMutationCallback);
					afterMutationCallback();
				},
				types: transitionTypes
			});
			ownerDocument.__reactViewTransition = transition;
			var viewTransitionAnimations = [];
			transition.ready.then(function() {
				for (var animations = ownerDocument.documentElement.getAnimations({ subtree: !0 }), i = 0; i < animations.length; i++) {
					var animation = animations[i], effect = animation.effect, pseudoElement = effect.pseudoElement;
					if (null != pseudoElement && pseudoElement.startsWith("::view-transition")) {
						viewTransitionAnimations.push(animation);
						animation = effect.getKeyframes();
						for (var height = pseudoElement = void 0, unchangedDimensions = !0, j = 0; j < animation.length; j++) {
							var keyframe = animation[j], w = keyframe.width;
							if (void 0 === pseudoElement) pseudoElement = w;
							else if (pseudoElement !== w) {
								unchangedDimensions = !1;
								break;
							}
							w = keyframe.height;
							if (void 0 === height) height = w;
							else if (height !== w) {
								unchangedDimensions = !1;
								break;
							}
							delete keyframe.width;
							delete keyframe.height;
							"none" === keyframe.transform && delete keyframe.transform;
						}
						unchangedDimensions && void 0 !== pseudoElement && void 0 !== height && (effect.setKeyframes(animation), unchangedDimensions = getComputedStyle(effect.target, effect.pseudoElement), unchangedDimensions.width !== pseudoElement || unchangedDimensions.height !== height) && (unchangedDimensions = animation[0], unchangedDimensions.width = pseudoElement, unchangedDimensions.height = height, unchangedDimensions = animation[animation.length - 1], unchangedDimensions.width = pseudoElement, unchangedDimensions.height = height, effect.setKeyframes(animation));
					}
				}
				spawnedWorkCallback();
			}, function(error) {
				ownerDocument.__reactViewTransition === transition && (ownerDocument.__reactViewTransition = null);
				try {
					if ("object" === typeof error && null !== error) switch (error.name) {
						case "InvalidStateError": if ("View transition was skipped because document visibility state is hidden." === error.message || "Skipping view transition because document visibility state has become hidden." === error.message || "Skipping view transition because viewport size changed." === error.message || "Transition was aborted because of invalid state" === error.message) error = null;
					}
					null !== error && errorCallback(error);
				} finally {
					mutationCallback(), layoutCallback(), spawnedWorkCallback();
				}
			});
			transition.finished.finally(function() {
				for (var i = 0; i < viewTransitionAnimations.length; i++) viewTransitionAnimations[i].cancel();
				ownerDocument.__reactViewTransition === transition && (ownerDocument.__reactViewTransition = null);
				passiveCallback();
			});
			return transition;
		} catch (x) {
			return mutationCallback(), layoutCallback(), spawnedWorkCallback(), null;
		}
	}
	function ViewTransitionPseudoElement(pseudo, name) {
		this._scope = document.documentElement;
		this._selector = "::view-transition-" + pseudo + "(" + name + ")";
	}
	ViewTransitionPseudoElement.prototype.animate = function(keyframes, options) {
		options = "number" === typeof options ? { duration: options } : assign({}, options);
		options.pseudoElement = this._selector;
		return this._scope.animate(keyframes, options);
	};
	ViewTransitionPseudoElement.prototype.getAnimations = function() {
		for (var scope = this._scope, selector = this._selector, animations = scope.getAnimations({ subtree: !0 }), result = [], i = 0; i < animations.length; i++) {
			var effect = animations[i].effect;
			null !== effect && effect.target === scope && effect.pseudoElement === selector && result.push(animations[i]);
		}
		return result;
	};
	ViewTransitionPseudoElement.prototype.getComputedStyle = function() {
		return getComputedStyle(this._scope, this._selector);
	};
	function createViewTransitionInstance(name) {
		return {
			name,
			group: new ViewTransitionPseudoElement("group", name),
			imagePair: new ViewTransitionPseudoElement("image-pair", name),
			old: new ViewTransitionPseudoElement("old", name),
			new: new ViewTransitionPseudoElement("new", name)
		};
	}
	function FragmentInstance(fragmentFiber) {
		this._fragmentFiber = fragmentFiber;
		this._observers = this._eventListeners = null;
	}
	FragmentInstance.prototype.addEventListener = function(type, listener, optionsOrUseCapture) {
		var signal = null, cleanup = null;
		if (null != optionsOrUseCapture && "boolean" !== typeof optionsOrUseCapture && (signal = optionsOrUseCapture.signal || null, null !== signal && signal.aborted)) return;
		null === this._eventListeners && (this._eventListeners = []);
		var listeners = this._eventListeners;
		if (-1 === indexOfEventListener(listeners, type, listener, optionsOrUseCapture)) {
			var fragmentInstance = this, attachedListener = listener;
			null != optionsOrUseCapture && "boolean" !== typeof optionsOrUseCapture && !0 === optionsOrUseCapture.once && (attachedListener = function(event) {
				fragmentInstance.removeEventListener(type, listener, optionsOrUseCapture);
				"function" === typeof listener ? listener.call(this, event) : listener.handleEvent(event);
			});
			null !== signal && (cleanup = fragmentInstance.removeEventListener.bind(fragmentInstance, type, listener, optionsOrUseCapture), signal.addEventListener("abort", cleanup, { once: !0 }), cleanup = signal.removeEventListener.bind(signal, "abort", cleanup));
			signal = getAttachOptions(optionsOrUseCapture);
			listeners.push({
				type,
				listener,
				optionsOrUseCapture,
				attachedListener,
				cleanup
			});
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, addEventListenerToChild, type, attachedListener, signal);
		}
		this._eventListeners = listeners;
	};
	function addEventListenerToChild(child, type, listener, optionsOrUseCapture) {
		getInstanceFromHostFiber(child).addEventListener(type, listener, optionsOrUseCapture);
		return !1;
	}
	FragmentInstance.prototype.removeEventListener = function(type, listener, optionsOrUseCapture) {
		var listeners = this._eventListeners;
		if (null !== listeners && (listener = indexOfEventListener(listeners, type, listener, optionsOrUseCapture), -1 !== listener)) {
			var _listeners$index = listeners[listener];
			optionsOrUseCapture = _listeners$index.attachedListener;
			var cleanup = _listeners$index.cleanup;
			_listeners$index = getAttachOptions(_listeners$index.optionsOrUseCapture);
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, removeEventListenerFromChild, type, optionsOrUseCapture, _listeners$index);
			listeners.splice(listener, 1);
			null !== cleanup && cleanup();
		}
	};
	function removeEventListenerFromChild(child, type, listener, optionsOrUseCapture) {
		getInstanceFromHostFiber(child).removeEventListener(type, listener, optionsOrUseCapture);
		return !1;
	}
	function getAttachOptions(opts) {
		return null != opts && "boolean" !== typeof opts && (!0 === opts.once || opts.signal instanceof AbortSignal) ? {
			capture: opts.capture,
			passive: opts.passive
		} : opts;
	}
	function normalizeListenerOptions(opts) {
		return null == opts ? "c=0" : "boolean" === typeof opts ? "c=" + (opts ? "1" : "0") : "c=" + (opts.capture ? "1" : "0");
	}
	function indexOfEventListener(eventListeners, type, listener, optionsOrUseCapture) {
		if (0 === eventListeners.length) return -1;
		optionsOrUseCapture = normalizeListenerOptions(optionsOrUseCapture);
		for (var i = 0; i < eventListeners.length; i++) {
			var item = eventListeners[i];
			if (item.type === type && item.listener === listener && normalizeListenerOptions(item.optionsOrUseCapture) === optionsOrUseCapture) return i;
		}
		return -1;
	}
	FragmentInstance.prototype.dispatchEvent = function(event) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		if (null === parentHostFiber) return !0;
		parentHostFiber = getInstanceFromHostFiber(parentHostFiber);
		var eventListeners = this._eventListeners;
		if (null !== eventListeners && 0 < eventListeners.length || !event.bubbles) {
			var temp = 9 === parentHostFiber.nodeType ? parentHostFiber.createComment("") : document.createTextNode("");
			if (eventListeners) for (var i = 0; i < eventListeners.length; i++) {
				var _eventListeners$i = eventListeners[i];
				temp.addEventListener(_eventListeners$i.type, _eventListeners$i.attachedListener, getAttachOptions(_eventListeners$i.optionsOrUseCapture));
			}
			parentHostFiber.appendChild(temp);
			event = temp.dispatchEvent(event);
			if (eventListeners) for (i = 0; i < eventListeners.length; i++) _eventListeners$i = eventListeners[i], temp.removeEventListener(_eventListeners$i.type, _eventListeners$i.attachedListener, getAttachOptions(_eventListeners$i.optionsOrUseCapture));
			parentHostFiber.removeChild(temp);
			return event;
		}
		return parentHostFiber.dispatchEvent(event);
	};
	FragmentInstance.prototype.focus = function(focusOptions) {
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !0, setFocusOnFiberIfFocusable, focusOptions, void 0, void 0);
	};
	function setFocusOnFiberIfFocusable(fiber, focusOptions) {
		if (6 === fiber.tag) return !1;
		fiber = getInstanceFromHostFiber(fiber);
		return setFocusIfFocusable(fiber, focusOptions);
	}
	FragmentInstance.prototype.focusLast = function(focusOptions) {
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !0, collectChildren, children, void 0, void 0);
		for (var i = children.length - 1; 0 <= i && !setFocusOnFiberIfFocusable(children[i], focusOptions); i--);
	};
	function collectChildren(child, collection) {
		collection.push(child);
		return !1;
	}
	FragmentInstance.prototype.blur = function() {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		null !== parentHostFiber && (parentHostFiber = getInstanceFromHostFiber(parentHostFiber), parentHostFiber = getOwnerDocumentFromRootContainer(parentHostFiber).activeElement, null !== parentHostFiber && traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, blurActiveElementWithinFragment, parentHostFiber, void 0, void 0));
	};
	function blurActiveElementWithinFragment(child, activeElement) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		return child === activeElement || child.contains(activeElement) ? (activeElement.blur(), !0) : !1;
	}
	FragmentInstance.prototype.observeUsing = function(observer) {
		null === this._observers && (this._observers = /* @__PURE__ */ new Set());
		this._observers.add(observer);
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, observeChild, observer, void 0, void 0);
	};
	function observeChild(child, observer) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		observer.observe(child);
		return !1;
	}
	FragmentInstance.prototype.unobserveUsing = function(observer) {
		var observers = this._observers;
		if (null !== observers && observers.has(observer)) {
			observers.delete(observer);
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, unobserveChild, observer, void 0, void 0);
			for (var i = observers = 0; i < pendingIntersectionUnobserves.length; i++) {
				var pending = pendingIntersectionUnobserves[i];
				pending.fragmentInstance === this && pending.observer === observer ? observer.unobserve(pending.instance) : pendingIntersectionUnobserves[observers++] = pending;
			}
			pendingIntersectionUnobserves.length = observers;
		}
	};
	function unobserveChild(child, observer) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		observer.unobserve(child);
		return !1;
	}
	var pendingIntersectionUnobserves = [];
	var intersectionUnobserveScheduled = !1;
	function schedulePendingIntersectionUnobserve(fragmentInstance, observer, instance) {
		pendingIntersectionUnobserves.push({
			fragmentInstance,
			observer,
			instance
		});
		intersectionUnobserveScheduled || (intersectionUnobserveScheduled = !0, requestPostPaintCallback(function() {
			intersectionUnobserveScheduled = !1;
			var pending = pendingIntersectionUnobserves;
			pendingIntersectionUnobserves = [];
			for (var i = 0; i < pending.length; i++) {
				var item = pending[i];
				item.observer.unobserve(item.instance);
			}
		}));
	}
	FragmentInstance.prototype.getClientRects = function() {
		var rects = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectClientRects, rects, void 0, void 0);
		return rects;
	};
	function collectClientRects(child, rects) {
		if (6 === child.tag) {
			child = child.stateNode;
			var range = child.ownerDocument.createRange();
			range.selectNodeContents(child);
			rects.push.apply(rects, range.getClientRects());
		} else child = getInstanceFromHostFiber(child), rects.push.apply(rects, child.getClientRects());
		return !1;
	}
	FragmentInstance.prototype.getRootNode = function(getRootNodeOptions) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		return null === parentHostFiber ? this : getInstanceFromHostFiber(parentHostFiber).getRootNode(getRootNodeOptions);
	};
	FragmentInstance.prototype.compareDocumentPosition = function(otherNode) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		if (null === parentHostFiber) return Node.DOCUMENT_POSITION_DISCONNECTED;
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectChildren, children, void 0, void 0);
		var parentHostInstance = getInstanceFromHostFiber(parentHostFiber);
		if (0 === children.length) {
			children = parentHostInstance;
			if (fiberIsPortaledIntoHost(this._fragmentFiber)) {
				a: {
					for (parentHostFiber = this._fragmentFiber.return; null !== parentHostFiber;) {
						if (4 === parentHostFiber.tag) {
							parentHostFiber = parentHostFiber.stateNode.containerInfo;
							break a;
						}
						if (3 === parentHostFiber.tag || 5 === parentHostFiber.tag || 27 === parentHostFiber.tag) break;
						parentHostFiber = parentHostFiber.return;
					}
					parentHostFiber = null;
				}
				null != parentHostFiber && (children = parentHostFiber);
			}
			parentHostFiber = this._fragmentFiber;
			var result = parentHostInstance = children.compareDocumentPosition(otherNode);
			children === otherNode ? result = Node.DOCUMENT_POSITION_CONTAINS : parentHostInstance & Node.DOCUMENT_POSITION_CONTAINED_BY && (children = getFragmentInstanceOrTextInstanceSiblings(parentHostFiber)[1], null === children ? result = Node.DOCUMENT_POSITION_PRECEDING : (otherNode = getInstanceFromHostFiber(children).compareDocumentPosition(otherNode), result = 0 === otherNode || otherNode & Node.DOCUMENT_POSITION_FOLLOWING ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING));
			return result |= Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
		}
		parentHostFiber = getInstanceFromHostFiber(children[0]);
		result = getInstanceFromHostFiber(children[children.length - 1]);
		var parentHostInstanceFromDOM = fiberIsPortaledIntoHost(this._fragmentFiber) ? parentHostFiber.parentElement : parentHostInstance;
		if (null == parentHostInstanceFromDOM) return Node.DOCUMENT_POSITION_DISCONNECTED;
		parentHostInstance = parentHostInstanceFromDOM.compareDocumentPosition(parentHostFiber) & Node.DOCUMENT_POSITION_CONTAINED_BY;
		parentHostInstanceFromDOM = parentHostInstanceFromDOM.compareDocumentPosition(result) & Node.DOCUMENT_POSITION_CONTAINED_BY;
		var firstResult = parentHostFiber.compareDocumentPosition(otherNode), lastResult = result.compareDocumentPosition(otherNode), otherNodeIsWithinFirstOrLastChild = firstResult & Node.DOCUMENT_POSITION_CONTAINED_BY || lastResult & Node.DOCUMENT_POSITION_CONTAINED_BY;
		lastResult = parentHostInstance && parentHostInstanceFromDOM && firstResult & Node.DOCUMENT_POSITION_FOLLOWING && lastResult & Node.DOCUMENT_POSITION_PRECEDING;
		parentHostFiber = parentHostInstance && parentHostFiber === otherNode || parentHostInstanceFromDOM && result === otherNode || otherNodeIsWithinFirstOrLastChild || lastResult ? Node.DOCUMENT_POSITION_CONTAINED_BY : !parentHostInstance && parentHostFiber === otherNode || !parentHostInstanceFromDOM && result === otherNode ? Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC : firstResult;
		return parentHostFiber & Node.DOCUMENT_POSITION_DISCONNECTED || parentHostFiber & Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC || validateDocumentPositionWithFiberTree(parentHostFiber, this._fragmentFiber, children[0], children[children.length - 1], otherNode) ? parentHostFiber : Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
	};
	function validateDocumentPositionWithFiberTree(documentPosition, fragmentFiber, precedingBoundaryFiber, followingBoundaryFiber, otherNode) {
		var otherFiber = getClosestInstanceFromNode(otherNode);
		if (documentPosition & Node.DOCUMENT_POSITION_CONTAINED_BY) {
			if (precedingBoundaryFiber = !!otherFiber) a: {
				for (; null !== otherFiber;) {
					if (7 === otherFiber.tag && (otherFiber === fragmentFiber || otherFiber.alternate === fragmentFiber)) {
						precedingBoundaryFiber = !0;
						break a;
					}
					otherFiber = otherFiber.return;
				}
				precedingBoundaryFiber = !1;
			}
			return precedingBoundaryFiber;
		}
		if (documentPosition & Node.DOCUMENT_POSITION_CONTAINS) {
			if (null === otherFiber) return otherFiber = otherNode.ownerDocument, otherNode === otherFiber || otherNode === otherFiber.documentElement || otherNode === otherFiber.body;
			a: {
				otherFiber = fragmentFiber;
				for (fragmentFiber = getFragmentParentInstanceOrContainerFiber(fragmentFiber); null !== otherFiber;) {
					if (!(5 !== otherFiber.tag && 3 !== otherFiber.tag && 27 !== otherFiber.tag || otherFiber !== fragmentFiber && otherFiber.alternate !== fragmentFiber)) {
						otherFiber = !0;
						break a;
					}
					otherFiber = otherFiber.return;
				}
				otherFiber = !1;
			}
			return otherFiber;
		}
		return documentPosition & Node.DOCUMENT_POSITION_PRECEDING ? ((fragmentFiber = !!otherFiber) && !(fragmentFiber = otherFiber === precedingBoundaryFiber) && (fragmentFiber = getLowestCommonAncestor(precedingBoundaryFiber, otherFiber, getParentForFragmentAncestors), null === fragmentFiber ? fragmentFiber = !1 : (traverseVisibleInstancesAndTextInstances(fragmentFiber, !0, isFiberPrecedingCheck, otherFiber, precedingBoundaryFiber), otherFiber = searchTarget, searchTarget = null, fragmentFiber = null !== otherFiber)), fragmentFiber) : documentPosition & Node.DOCUMENT_POSITION_FOLLOWING ? ((fragmentFiber = !!otherFiber) && !(fragmentFiber = otherFiber === followingBoundaryFiber) && (fragmentFiber = getLowestCommonAncestor(followingBoundaryFiber, otherFiber, getParentForFragmentAncestors), null === fragmentFiber ? fragmentFiber = !1 : (traverseVisibleInstancesAndTextInstances(fragmentFiber, !0, isFiberFollowingCheck, otherFiber, followingBoundaryFiber), otherFiber = searchTarget, searchBoundary = searchTarget = null, fragmentFiber = null !== otherFiber)), fragmentFiber) : !1;
	}
	function scrollTextNodeIntoView(textNode, resolvedAlignToTop) {
		var range = textNode.ownerDocument.createRange();
		range.selectNodeContents(textNode);
		textNode = range.getBoundingClientRect();
		window.scrollTo(window.scrollX + textNode.left, resolvedAlignToTop ? window.scrollY + textNode.top : window.scrollY + textNode.bottom - window.innerHeight);
	}
	FragmentInstance.prototype.scrollIntoView = function(alignToTop) {
		if ("object" === typeof alignToTop) throw Error(formatProdErrorMessage(566));
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectChildren, children, void 0, void 0);
		var resolvedAlignToTop = !1 !== alignToTop;
		if (0 === children.length) {
			var hostSiblings = getFragmentInstanceOrTextInstanceSiblings(this._fragmentFiber);
			hostSiblings = resolvedAlignToTop ? hostSiblings[1] || hostSiblings[0] || getFragmentParentInstanceOrContainerFiber(this._fragmentFiber) : hostSiblings[0] || hostSiblings[1];
			if (null === hostSiblings) return;
			if (6 === hostSiblings.tag) {
				alignToTop = getInstanceFromHostFiber(hostSiblings);
				scrollTextNodeIntoView(alignToTop, resolvedAlignToTop);
				return;
			}
			hostSiblings = getInstanceFromHostFiber(hostSiblings);
			if (9 !== hostSiblings.nodeType) {
				if (11 === hostSiblings.nodeType) {
					resolvedAlignToTop = "host" in hostSiblings ? hostSiblings.host : null;
					null !== resolvedAlignToTop && resolvedAlignToTop.scrollIntoView(alignToTop);
					return;
				}
				hostSiblings.scrollIntoView(alignToTop);
			}
		}
		for (hostSiblings = resolvedAlignToTop ? children.length - 1 : 0; hostSiblings !== (resolvedAlignToTop ? -1 : children.length);) {
			var child = children[hostSiblings];
			6 === child.tag ? (child = getInstanceFromHostFiber(child), scrollTextNodeIntoView(child, resolvedAlignToTop)) : getInstanceFromHostFiber(child).scrollIntoView(alignToTop);
			hostSiblings += resolvedAlignToTop ? -1 : 1;
		}
	};
	function addFragmentHandleToFiber(child, fragmentInstance) {
		child = getInstanceFromHostFiber(child);
		addFragmentHandleToInstance(child, fragmentInstance);
		return !1;
	}
	function addFragmentHandleToInstance(instance, fragmentInstance) {
		instance.reactFragments ??= /* @__PURE__ */ new Set();
		instance.reactFragments.add(fragmentInstance);
	}
	function commitNewChildToFragmentInstance(childInstance, fragmentInstance) {
		var eventListeners = fragmentInstance._eventListeners;
		if (null !== eventListeners) for (var i$jscomp$0 = 0; i$jscomp$0 < eventListeners.length; i$jscomp$0++) {
			var _eventListeners$i3 = eventListeners[i$jscomp$0];
			childInstance.addEventListener(_eventListeners$i3.type, _eventListeners$i3.attachedListener, getAttachOptions(_eventListeners$i3.optionsOrUseCapture));
		}
		3 !== childInstance.nodeType && (eventListeners = fragmentInstance._observers, null !== eventListeners && eventListeners.forEach(function(observer) {
			for (var writeIdx = 0, i = 0; i < pendingIntersectionUnobserves.length; i++) {
				var pending = pendingIntersectionUnobserves[i];
				if (pending.fragmentInstance !== fragmentInstance || pending.observer !== observer || pending.instance !== childInstance) pendingIntersectionUnobserves[writeIdx++] = pending;
			}
			pendingIntersectionUnobserves.length = writeIdx;
			observer.observe(childInstance);
		}), addFragmentHandleToInstance(childInstance, fragmentInstance));
	}
	function deleteChildFromFragmentInstance(childInstance, fragmentInstance) {
		var eventListeners = fragmentInstance._eventListeners;
		if (null !== eventListeners) for (var i = 0; i < eventListeners.length; i++) {
			var _eventListeners$i4 = eventListeners[i];
			childInstance.removeEventListener(_eventListeners$i4.type, _eventListeners$i4.attachedListener, getAttachOptions(_eventListeners$i4.optionsOrUseCapture));
		}
		3 !== childInstance.nodeType && (eventListeners = fragmentInstance._observers, null !== eventListeners && eventListeners.forEach(function(observer) {
			"string" === typeof observer.rootMargin ? schedulePendingIntersectionUnobserve(fragmentInstance, observer, childInstance) : observer.unobserve(childInstance);
		}), null != childInstance.reactFragments && childInstance.reactFragments.delete(fragmentInstance));
	}
	function clearContainerSparingly(container) {
		var nextNode = container.firstChild;
		nextNode && 10 === nextNode.nodeType && (nextNode = nextNode.nextSibling);
		for (; nextNode;) {
			var node = nextNode;
			nextNode = nextNode.nextSibling;
			switch (node.nodeName) {
				case "HTML":
				case "HEAD":
				case "BODY":
					clearContainerSparingly(node);
					detachDeletedInstance(node);
					continue;
				case "SCRIPT":
				case "STYLE": continue;
				case "LINK": if ("stylesheet" === node.rel.toLowerCase()) continue;
			}
			container.removeChild(node);
		}
	}
	function canHydrateInstance(instance, type, props, inRootOrSingleton) {
		for (; 1 === instance.nodeType;) {
			var anyProps = props;
			if (instance.nodeName.toLowerCase() !== type.toLowerCase()) {
				if (!inRootOrSingleton && ("INPUT" !== instance.nodeName || "hidden" !== instance.type)) break;
			} else if (!inRootOrSingleton) if ("input" === type && "hidden" === instance.type) {
				var name = null == anyProps.name ? null : "" + anyProps.name;
				if ("hidden" === anyProps.type && instance.getAttribute("name") === name) return instance;
			} else return instance;
			else if (!instance[internalHoistableMarker]) switch (type) {
				case "meta":
					if (!instance.hasAttribute("itemprop")) break;
					return instance;
				case "link":
					name = instance.getAttribute("rel");
					if ("stylesheet" === name && instance.hasAttribute("data-precedence")) break;
					else if (name !== anyProps.rel || instance.getAttribute("href") !== (null == anyProps.href || "" === anyProps.href ? null : anyProps.href) || instance.getAttribute("crossorigin") !== (null == anyProps.crossOrigin ? null : anyProps.crossOrigin) || instance.getAttribute("title") !== (null == anyProps.title ? null : anyProps.title)) break;
					return instance;
				case "style":
					if (instance.hasAttribute("data-precedence")) break;
					return instance;
				case "script":
					name = instance.getAttribute("src");
					if ((name !== (null == anyProps.src ? null : anyProps.src) || instance.getAttribute("type") !== (null == anyProps.type ? null : anyProps.type) || instance.getAttribute("crossorigin") !== (null == anyProps.crossOrigin ? null : anyProps.crossOrigin)) && name && instance.hasAttribute("async") && !instance.hasAttribute("itemprop")) break;
					return instance;
				default: return instance;
			}
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) break;
		}
		return null;
	}
	function canHydrateTextInstance(instance, text, inRootOrSingleton) {
		if ("" === text) return null;
		for (; 3 !== instance.nodeType;) {
			if ((1 !== instance.nodeType || "INPUT" !== instance.nodeName || "hidden" !== instance.type) && !inRootOrSingleton) return null;
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) return null;
		}
		return instance;
	}
	function canHydrateHydrationBoundary(instance, inRootOrSingleton) {
		for (; 8 !== instance.nodeType;) {
			if ((1 !== instance.nodeType || "INPUT" !== instance.nodeName || "hidden" !== instance.type) && !inRootOrSingleton) return null;
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) return null;
		}
		return instance;
	}
	function isSuspenseInstancePending(instance) {
		return "$?" === instance.data || "$~" === instance.data;
	}
	function isSuspenseInstanceFallback(instance) {
		return "$!" === instance.data || "$?" === instance.data && "loading" !== instance.ownerDocument.readyState;
	}
	function registerSuspenseInstanceRetry(instance, callback) {
		var ownerDocument = instance.ownerDocument;
		if ("$~" === instance.data) instance._reactRetry = callback;
		else if ("$?" !== instance.data || "loading" !== ownerDocument.readyState) callback();
		else {
			var listener = function() {
				callback();
				ownerDocument.removeEventListener("DOMContentLoaded", listener);
			};
			ownerDocument.addEventListener("DOMContentLoaded", listener);
			instance._reactRetry = listener;
		}
	}
	function getNextHydratable(node) {
		for (; null != node; node = node.nextSibling) {
			var nodeType = node.nodeType;
			if (1 === nodeType || 3 === nodeType) break;
			if (8 === nodeType) {
				nodeType = node.data;
				if ("$" === nodeType || "$!" === nodeType || "$?" === nodeType || "$~" === nodeType || "&" === nodeType || "F!" === nodeType || "F" === nodeType) break;
				if ("/$" === nodeType || "/&" === nodeType) return null;
			}
		}
		return node;
	}
	var previousHydratableOnEnteringScopedSingleton = null;
	function getNextHydratableInstanceAfterHydrationBoundary(hydrationInstance) {
		hydrationInstance = hydrationInstance.nextSibling;
		for (var depth = 0; hydrationInstance;) {
			if (8 === hydrationInstance.nodeType) {
				var data = hydrationInstance.data;
				if ("/$" === data || "/&" === data) {
					if (0 === depth) return getNextHydratable(hydrationInstance.nextSibling);
					depth--;
				} else "$" !== data && "$!" !== data && "$?" !== data && "$~" !== data && "&" !== data || depth++;
			}
			hydrationInstance = hydrationInstance.nextSibling;
		}
		return null;
	}
	function getParentHydrationBoundary(targetInstance) {
		targetInstance = targetInstance.previousSibling;
		for (var depth = 0; targetInstance;) {
			if (8 === targetInstance.nodeType) {
				var data = targetInstance.data;
				if ("$" === data || "$!" === data || "$?" === data || "$~" === data || "&" === data) {
					if (0 === depth) return targetInstance;
					depth--;
				} else "/$" !== data && "/&" !== data || depth++;
			}
			targetInstance = targetInstance.previousSibling;
		}
		return null;
	}
	function setFocusIfFocusable(node, focusOptions) {
		function handleFocus() {
			didFocus = !0;
		}
		if (node.ownerDocument.activeElement === node) return !0;
		var didFocus = !1;
		try {
			node.ownerDocument.addEventListener("focus", handleFocus, !0), (node.focus || HTMLElement.prototype.focus).call(node, focusOptions);
		} finally {
			node.ownerDocument.removeEventListener("focus", handleFocus, !0);
		}
		return didFocus;
	}
	function requestPostPaintCallback(callback) {
		localRequestAnimationFrame(function() {
			localRequestAnimationFrame(function(time) {
				return callback(time);
			});
		});
	}
	function resolveSingletonInstance(type, props, rootContainerInstance) {
		props = getOwnerDocumentFromRootContainer(rootContainerInstance);
		switch (type) {
			case "html":
				type = props.documentElement;
				if (!type) throw Error(formatProdErrorMessage(452));
				return type;
			case "head":
				type = props.head;
				if (!type) throw Error(formatProdErrorMessage(453));
				return type;
			case "body":
				type = props.body;
				if (!type) throw Error(formatProdErrorMessage(454));
				return type;
			default: throw Error(formatProdErrorMessage(451));
		}
	}
	function releaseSingletonInstance(instance, type, props) {
		for (var propKey in props) {
			var propValue = props[propKey];
			props.hasOwnProperty(propKey) && null != propValue && setProp(instance, type, propKey, null, emptyProps, propValue);
		}
		null != props.dangerouslySetInnerHTML && (instance.textContent = "");
		instance.onclick === noop$1 && (instance.onclick = null);
		detachDeletedInstance(instance);
	}
	function clearSingletonPreambleContribution(instance) {
		for (var attributes = instance.attributes; attributes.length;) instance.removeAttributeNode(attributes[0]);
		detachDeletedInstance(instance);
	}
	var preloadPropsMap = /* @__PURE__ */ new Map();
	var preconnectsSet = /* @__PURE__ */ new Set();
	function getHoistableRoot(container) {
		if ("function" === typeof container.getRootNode) {
			var rootNode = container.getRootNode();
			if (9 === rootNode.nodeType || 11 === rootNode.nodeType) return rootNode;
		}
		return 9 === container.nodeType ? container : container.ownerDocument;
	}
	var previousDispatcher = ReactDOMSharedInternals.d;
	ReactDOMSharedInternals.d = {
		f: flushSyncWork,
		r: requestFormReset,
		D: prefetchDNS,
		C: preconnect,
		L: preload,
		m: preloadModule,
		X: preinitScript,
		S: preinitStyle,
		M: preinitModuleScript
	};
	function flushSyncWork() {
		var previousWasRendering = previousDispatcher.f(), wasRendering = flushSyncWork$1();
		return previousWasRendering || wasRendering;
	}
	function requestFormReset(form) {
		var formInst = getInstanceFromNode(form);
		null !== formInst && 5 === formInst.tag && "form" === formInst.type ? requestFormReset$1(formInst) : previousDispatcher.r(form);
	}
	var globalDocument = "undefined" === typeof document ? null : document;
	function preconnectAs(rel, href, crossOrigin) {
		var ownerDocument = globalDocument;
		if (ownerDocument && "string" === typeof href && href) {
			var limitedEscapedHref = escapeSelectorAttributeValueInsideDoubleQuotes(href);
			limitedEscapedHref = "link[rel=\"" + rel + "\"][href=\"" + limitedEscapedHref + "\"]";
			"string" === typeof crossOrigin && (limitedEscapedHref += "[crossorigin=\"" + crossOrigin + "\"]");
			preconnectsSet.has(limitedEscapedHref) || (preconnectsSet.add(limitedEscapedHref), rel = {
				rel,
				crossOrigin,
				href
			}, null === ownerDocument.querySelector(limitedEscapedHref) && (href = ownerDocument.createElement("link"), setInitialProperties(href, "link", rel), markNodeAsHoistable(href), ownerDocument.head.appendChild(href)));
		}
	}
	function prefetchDNS(href) {
		previousDispatcher.D(href);
		preconnectAs("dns-prefetch", href, null);
	}
	function preconnect(href, crossOrigin) {
		previousDispatcher.C(href, crossOrigin);
		preconnectAs("preconnect", href, crossOrigin);
	}
	function preload(href, as, options) {
		previousDispatcher.L(href, as, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href && as) {
			var preloadSelector = "link[rel=\"preload\"][as=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(as) + "\"]";
			"image" === as ? options && options.imageSrcSet ? (preloadSelector += "[imagesrcset=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(options.imageSrcSet) + "\"]", "string" === typeof options.imageSizes && (preloadSelector += "[imagesizes=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(options.imageSizes) + "\"]")) : preloadSelector += "[href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]" : preloadSelector += "[href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]";
			var key = preloadSelector;
			switch (as) {
				case "style":
					key = getStyleKey(href);
					break;
				case "script": key = getScriptKey(href);
			}
			if (!(preloadPropsMap.has(key) || (href = assign({
				rel: "preload",
				href: "image" === as && options && options.imageSrcSet ? void 0 : href,
				as
			}, options), preloadPropsMap.set(key, href), null !== ownerDocument.querySelector(preloadSelector) || "style" === as && ownerDocument.querySelector(getStylesheetSelectorFromKey(key)) || "script" === as && ownerDocument.querySelector(getScriptSelectorFromKey(key))))) {
				var instance = ownerDocument.createElement("link");
				setInitialProperties(instance, "link", href);
				"style" === as && (instance[internalLoadPendingKey] = !0, instance.onload = instance.onerror = function() {
					clearPendingLoadOnNode(instance);
				});
				markNodeAsHoistable(instance);
				ownerDocument.head.appendChild(instance);
			}
		}
	}
	function preloadModule(href, options) {
		previousDispatcher.m(href, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href) {
			var as = options && "string" === typeof options.as ? options.as : "script", preloadSelector = "link[rel=\"modulepreload\"][as=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(as) + "\"][href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]", key = preloadSelector;
			switch (as) {
				case "audioworklet":
				case "paintworklet":
				case "serviceworker":
				case "sharedworker":
				case "worker":
				case "script": key = getScriptKey(href);
			}
			if (!preloadPropsMap.has(key) && (href = assign({
				rel: "modulepreload",
				href
			}, options), preloadPropsMap.set(key, href), null === ownerDocument.querySelector(preloadSelector))) {
				switch (as) {
					case "audioworklet":
					case "paintworklet":
					case "serviceworker":
					case "sharedworker":
					case "worker":
					case "script": if (ownerDocument.querySelector(getScriptSelectorFromKey(key))) return;
				}
				as = ownerDocument.createElement("link");
				setInitialProperties(as, "link", href);
				markNodeAsHoistable(as);
				ownerDocument.head.appendChild(as);
			}
		}
	}
	function preinitStyle(href, precedence, options) {
		previousDispatcher.S(href, precedence, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href) {
			var styles = getResourcesFromRoot(ownerDocument).hoistableStyles, key = getStyleKey(href);
			precedence = precedence || "default";
			var resource = styles.get(key);
			if (!resource) {
				var state = {
					loading: 0,
					preload: null
				};
				if (resource = ownerDocument.querySelector(getStylesheetSelectorFromKey(key))) state.loading = 5;
				else {
					href = assign({
						rel: "stylesheet",
						href,
						"data-precedence": precedence
					}, options);
					(options = preloadPropsMap.get(key)) && adoptPreloadPropsForStylesheet(href, options);
					var link = resource = ownerDocument.createElement("link");
					markNodeAsHoistable(link);
					setInitialProperties(link, "link", href);
					link._p = new Promise(function(resolve, reject) {
						link.onload = resolve;
						link.onerror = reject;
					});
					link.addEventListener("load", function() {
						state.loading |= 1;
					});
					link.addEventListener("error", function() {
						state.loading |= 2;
					});
					state.loading |= 4;
					insertStylesheet(resource, precedence, ownerDocument);
				}
				resource = {
					type: "stylesheet",
					instance: resource,
					count: 1,
					state
				};
				styles.set(key, resource);
			}
		}
	}
	function preinitScript(src, options) {
		previousDispatcher.X(src, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && src) {
			var scripts = getResourcesFromRoot(ownerDocument).hoistableScripts, key = getScriptKey(src), resource = scripts.get(key);
			resource || (resource = ownerDocument.querySelector(getScriptSelectorFromKey(key)), resource || (src = assign({
				src,
				async: !0
			}, options), (options = preloadPropsMap.get(key)) && adoptPreloadPropsForScript(src, options), resource = ownerDocument.createElement("script"), markNodeAsHoistable(resource), setInitialProperties(resource, "link", src), ownerDocument.head.appendChild(resource)), resource = {
				type: "script",
				instance: resource,
				count: 1,
				state: null
			}, scripts.set(key, resource));
		}
	}
	function preinitModuleScript(src, options) {
		previousDispatcher.M(src, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && src) {
			var scripts = getResourcesFromRoot(ownerDocument).hoistableScripts, key = getScriptKey(src), resource = scripts.get(key);
			resource || (resource = ownerDocument.querySelector(getScriptSelectorFromKey(key)), resource || (src = assign({
				src,
				async: !0,
				type: "module"
			}, options), (options = preloadPropsMap.get(key)) && adoptPreloadPropsForScript(src, options), resource = ownerDocument.createElement("script"), markNodeAsHoistable(resource), setInitialProperties(resource, "link", src), ownerDocument.head.appendChild(resource)), resource = {
				type: "script",
				instance: resource,
				count: 1,
				state: null
			}, scripts.set(key, resource));
		}
	}
	function getResource(type, currentProps, pendingProps, currentResource) {
		var JSCompiler_inline_result = (JSCompiler_inline_result = rootInstanceStackCursor.current) ? getHoistableRoot(JSCompiler_inline_result) : null;
		if (!JSCompiler_inline_result) throw Error(formatProdErrorMessage(446));
		switch (type) {
			case "meta":
			case "title": return null;
			case "style": return "string" === typeof pendingProps.precedence && "string" === typeof pendingProps.href ? (pendingProps = getStyleKey(pendingProps.href), currentProps = getResourcesFromRoot(JSCompiler_inline_result).hoistableStyles, currentResource = currentProps.get(pendingProps), currentResource || (currentResource = {
				type: "style",
				instance: null,
				count: 0,
				state: null
			}, currentProps.set(pendingProps, currentResource)), currentResource) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			case "link":
				if ("stylesheet" === pendingProps.rel && "string" === typeof pendingProps.href && "string" === typeof pendingProps.precedence) {
					type = getStyleKey(pendingProps.href);
					var styles$268 = getResourcesFromRoot(JSCompiler_inline_result).hoistableStyles, resource$269 = styles$268.get(type);
					resource$269 || (JSCompiler_inline_result = JSCompiler_inline_result.ownerDocument || JSCompiler_inline_result, resource$269 = {
						type: "stylesheet",
						instance: null,
						count: 0,
						state: {
							loading: 0,
							preload: null
						}
					}, styles$268.set(type, resource$269), (styles$268 = JSCompiler_inline_result.querySelector(getStylesheetSelectorFromKey(type))) ? styles$268._p || (resource$269.instance = styles$268, resource$269.state.loading = 5) : (styles$268 = preloadPropsMap.get(type), styles$268 || (styles$268 = {
						rel: "preload",
						as: "style",
						href: pendingProps.href,
						crossOrigin: pendingProps.crossOrigin,
						integrity: pendingProps.integrity,
						media: pendingProps.media,
						hrefLang: pendingProps.hrefLang,
						referrerPolicy: pendingProps.referrerPolicy
					}, preloadPropsMap.set(type, styles$268)), preloadStylesheet(JSCompiler_inline_result, type, styles$268, resource$269.state)));
					if (currentProps && null === currentResource) throw Error(formatProdErrorMessage(528, ""));
					return resource$269;
				}
				if (currentProps && null !== currentResource) throw Error(formatProdErrorMessage(529, ""));
				return null;
			case "script": return currentProps = pendingProps.async, pendingProps = pendingProps.src, "string" === typeof pendingProps && currentProps && "function" !== typeof currentProps && "symbol" !== typeof currentProps ? (pendingProps = getScriptKey(pendingProps), currentProps = getResourcesFromRoot(JSCompiler_inline_result).hoistableScripts, currentResource = currentProps.get(pendingProps), currentResource || (currentResource = {
				type: "script",
				instance: null,
				count: 0,
				state: null
			}, currentProps.set(pendingProps, currentResource)), currentResource) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			default: throw Error(formatProdErrorMessage(444, type));
		}
	}
	function getStyleKey(href) {
		return "href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"";
	}
	function getStylesheetSelectorFromKey(key) {
		return "link[rel=\"stylesheet\"][" + key + "]";
	}
	function stylesheetPropsFromRawProps(rawProps) {
		return assign({}, rawProps, {
			"data-precedence": rawProps.precedence,
			precedence: null
		});
	}
	function preloadStylesheet(ownerDocument, key, preloadProps, state) {
		if (key = ownerDocument.querySelector("link[rel=\"preload\"][as=\"style\"][" + key + "]")) {
			if (!0 !== key[internalLoadPendingKey]) {
				state.loading = 1;
				return;
			}
		} else key = ownerDocument.createElement("link"), key[internalLoadPendingKey] = !0, key.onload = key.onerror = clearPendingLoadOnNode.bind(null, key), setInitialProperties(key, "link", preloadProps), markNodeAsHoistable(key), ownerDocument.head.appendChild(key);
		state.preload = key;
		key.addEventListener("load", function() {
			return state.loading |= 1;
		});
		key.addEventListener("error", function() {
			return state.loading |= 2;
		});
	}
	function getScriptKey(src) {
		return "[src=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(src) + "\"]";
	}
	function getScriptSelectorFromKey(key) {
		return "script[async]" + key;
	}
	function acquireResource(hoistableRoot, resource, props) {
		resource.count++;
		if (null === resource.instance) switch (resource.type) {
			case "style":
				var instance = hoistableRoot.querySelector("style[data-href~=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(props.href) + "\"]");
				if (instance) return resource.instance = instance, markNodeAsHoistable(instance), instance;
				var styleProps = assign({}, props, {
					"data-href": props.href,
					"data-precedence": props.precedence,
					href: null,
					precedence: null
				});
				instance = (hoistableRoot.ownerDocument || hoistableRoot).createElement("style");
				markNodeAsHoistable(instance);
				setInitialProperties(instance, "style", styleProps);
				insertStylesheet(instance, props.precedence, hoistableRoot);
				return resource.instance = instance;
			case "stylesheet":
				styleProps = getStyleKey(props.href);
				var instance$274 = hoistableRoot.querySelector(getStylesheetSelectorFromKey(styleProps));
				if (instance$274) return resource.state.loading |= 4, resource.instance = instance$274, markNodeAsHoistable(instance$274), instance$274;
				instance = stylesheetPropsFromRawProps(props);
				(styleProps = preloadPropsMap.get(styleProps)) && adoptPreloadPropsForStylesheet(instance, styleProps);
				instance$274 = (hoistableRoot.ownerDocument || hoistableRoot).createElement("link");
				markNodeAsHoistable(instance$274);
				var linkInstance = instance$274;
				linkInstance._p = new Promise(function(resolve, reject) {
					linkInstance.onload = resolve;
					linkInstance.onerror = reject;
				});
				setInitialProperties(instance$274, "link", instance);
				resource.state.loading |= 4;
				insertStylesheet(instance$274, props.precedence, hoistableRoot);
				return resource.instance = instance$274;
			case "script":
				instance$274 = getScriptKey(props.src);
				if (styleProps = hoistableRoot.querySelector(getScriptSelectorFromKey(instance$274))) return resource.instance = styleProps, markNodeAsHoistable(styleProps), styleProps;
				instance = props;
				if (styleProps = preloadPropsMap.get(instance$274)) instance = assign({}, props), adoptPreloadPropsForScript(instance, styleProps);
				hoistableRoot = hoistableRoot.ownerDocument || hoistableRoot;
				styleProps = hoistableRoot.createElement("script");
				markNodeAsHoistable(styleProps);
				setInitialProperties(styleProps, "link", instance);
				hoistableRoot.head.appendChild(styleProps);
				return resource.instance = styleProps;
			case "void": return null;
			default: throw Error(formatProdErrorMessage(443, resource.type));
		}
		else "stylesheet" === resource.type && 0 === (resource.state.loading & 4) && (instance = resource.instance, resource.state.loading |= 4, insertStylesheet(instance, props.precedence, hoistableRoot));
		return resource.instance;
	}
	function insertStylesheet(instance, precedence, root) {
		for (var nodes = root.querySelectorAll("link[rel=\"stylesheet\"][data-precedence],style[data-precedence]"), last = nodes.length ? nodes[nodes.length - 1] : null, prior = last, i = 0; i < nodes.length; i++) {
			var node = nodes[i];
			if (node.dataset.precedence === precedence) prior = node;
			else if (prior !== last) break;
		}
		prior ? prior.parentNode.insertBefore(instance, prior.nextSibling) : (precedence = 9 === root.nodeType ? root.head : root, precedence.insertBefore(instance, precedence.firstChild));
	}
	function adoptPreloadPropsForStylesheet(stylesheetProps, preloadProps) {
		stylesheetProps.crossOrigin ??= preloadProps.crossOrigin;
		stylesheetProps.referrerPolicy ??= preloadProps.referrerPolicy;
		stylesheetProps.title ??= preloadProps.title;
	}
	function adoptPreloadPropsForScript(scriptProps, preloadProps) {
		scriptProps.crossOrigin ??= preloadProps.crossOrigin;
		scriptProps.referrerPolicy ??= preloadProps.referrerPolicy;
		scriptProps.integrity ??= preloadProps.integrity;
	}
	var tagCaches = null;
	function getHydratableHoistableCache(type, keyAttribute, ownerDocument) {
		if (null === tagCaches) {
			var cache = /* @__PURE__ */ new Map();
			var caches = tagCaches = /* @__PURE__ */ new Map();
			caches.set(ownerDocument, cache);
		} else caches = tagCaches, cache = caches.get(ownerDocument), cache || (cache = /* @__PURE__ */ new Map(), caches.set(ownerDocument, cache));
		if (cache.has(type)) return cache;
		cache.set(type, null);
		ownerDocument = ownerDocument.getElementsByTagName(type);
		for (caches = 0; caches < ownerDocument.length; caches++) {
			var node = ownerDocument[caches];
			if (!(node[internalHoistableMarker] || node[internalInstanceKey] || "link" === type && "stylesheet" === node.getAttribute("rel")) && "http://www.w3.org/2000/svg" !== node.namespaceURI) {
				var nodeKey = node.getAttribute(keyAttribute) || "";
				nodeKey = type + nodeKey;
				var existing = cache.get(nodeKey);
				existing ? existing.push(node) : cache.set(nodeKey, [node]);
			}
		}
		return cache;
	}
	function mountHoistable(hoistableRoot, type, instance) {
		hoistableRoot = hoistableRoot.ownerDocument || hoistableRoot;
		hoistableRoot.head.insertBefore(instance, "title" === type ? hoistableRoot.querySelector("head > title") : null);
	}
	function isHostHoistableType(type, props, hostContext) {
		if (1 === hostContext || null != props.itemProp) return !1;
		switch (type) {
			case "meta":
			case "title": return !0;
			case "style":
				if ("string" !== typeof props.precedence || "string" !== typeof props.href || "" === props.href) break;
				return !0;
			case "link":
				if ("string" !== typeof props.rel || "string" !== typeof props.href || "" === props.href || props.onLoad || props.onError) break;
				switch (props.rel) {
					case "stylesheet": return type = props.disabled, "string" === typeof props.precedence && null == type;
					default: return !0;
				}
			case "script": if (props.async && "function" !== typeof props.async && "symbol" !== typeof props.async && !props.onLoad && !props.onError && props.src && "string" === typeof props.src) return !0;
		}
		return !1;
	}
	function maySuspendCommit(type, props) {
		return "img" === type && null != props.src && "" !== props.src && null == props.onLoad && "lazy" !== props.loading;
	}
	function preloadResource(resource) {
		return "stylesheet" === resource.type && 0 === (resource.state.loading & 3) ? !1 : !0;
	}
	function estimateImageBytes(instance) {
		return (instance.width || 100) * (instance.height || 100) * ("number" === typeof devicePixelRatio ? devicePixelRatio : 1) * .25;
	}
	function suspendInstance(state, instance) {
		"function" === typeof instance.decode && (state.imgCount++, instance.complete || (state.imgBytes += estimateImageBytes(instance), state.suspenseyImages.push(instance)), state = onUnsuspendImg.bind(state), instance.decode().then(state, state));
	}
	function suspendResource(state, hoistableRoot, resource, props) {
		if ("stylesheet" === resource.type && ("string" !== typeof props.media || !1 !== matchMedia(props.media).matches) && 0 === (resource.state.loading & 4)) {
			if (null === resource.instance) {
				var key = getStyleKey(props.href), instance = hoistableRoot.querySelector(getStylesheetSelectorFromKey(key));
				if (instance) {
					hoistableRoot = instance._p;
					null !== hoistableRoot && "object" === typeof hoistableRoot && "function" === typeof hoistableRoot.then && (state.count++, state = onUnsuspend.bind(state), hoistableRoot.then(state, state));
					resource.state.loading |= 4;
					resource.instance = instance;
					markNodeAsHoistable(instance);
					return;
				}
				instance = hoistableRoot.ownerDocument || hoistableRoot;
				props = stylesheetPropsFromRawProps(props);
				(key = preloadPropsMap.get(key)) && adoptPreloadPropsForStylesheet(props, key);
				instance = instance.createElement("link");
				markNodeAsHoistable(instance);
				var linkInstance = instance;
				linkInstance._p = new Promise(function(resolve, reject) {
					linkInstance.onload = resolve;
					linkInstance.onerror = reject;
				});
				setInitialProperties(instance, "link", props);
				resource.instance = instance;
			}
			null === state.stylesheets && (state.stylesheets = /* @__PURE__ */ new Map());
			state.stylesheets.set(resource, hoistableRoot);
			(hoistableRoot = resource.state.preload) && 0 === (resource.state.loading & 3) && (state.count++, resource = onUnsuspend.bind(state), hoistableRoot.addEventListener("load", resource), hoistableRoot.addEventListener("error", resource));
		}
	}
	var estimatedBytesWithinLimit = 0;
	function waitForCommitToBeReady(state, timeoutOffset) {
		state.stylesheets && 0 === state.count && insertSuspendedStylesheets(state, state.stylesheets);
		return 0 < state.count || 0 < state.imgCount ? function(commit) {
			var stylesheetTimer = setTimeout(function() {
				state.stylesheets && insertSuspendedStylesheets(state, state.stylesheets);
				if (state.unsuspend) {
					var unsuspend = state.unsuspend;
					state.unsuspend = null;
					unsuspend();
				}
			}, 6e4 + timeoutOffset);
			0 < state.imgBytes && 0 === estimatedBytesWithinLimit && (estimatedBytesWithinLimit = 62500 * estimateBandwidth());
			var imgTimer = setTimeout(function() {
				state.waitingForImages = !1;
				if (0 === state.count && (state.stylesheets && insertSuspendedStylesheets(state, state.stylesheets), state.unsuspend)) {
					var unsuspend = state.unsuspend;
					state.unsuspend = null;
					unsuspend();
				}
			}, (state.imgBytes > estimatedBytesWithinLimit ? 50 : 800) + timeoutOffset);
			state.unsuspend = commit;
			return function() {
				state.unsuspend = null;
				clearTimeout(stylesheetTimer);
				clearTimeout(imgTimer);
			};
		} : null;
	}
	function checkIfFullyUnsuspended(state) {
		if (0 === state.count && (0 === state.imgCount || !state.waitingForImages)) {
			if (state.stylesheets) insertSuspendedStylesheets(state, state.stylesheets);
			else if (state.unsuspend) {
				var unsuspend = state.unsuspend;
				state.unsuspend = null;
				unsuspend();
			}
		}
	}
	function onUnsuspend() {
		this.count--;
		checkIfFullyUnsuspended(this);
	}
	function onUnsuspendImg() {
		this.imgCount--;
		checkIfFullyUnsuspended(this);
	}
	var precedencesByRoot = null;
	function insertSuspendedStylesheets(state, resources) {
		state.stylesheets = null;
		null !== state.unsuspend && (state.count++, precedencesByRoot = /* @__PURE__ */ new Map(), resources.forEach(insertStylesheetIntoRoot, state), precedencesByRoot = null, onUnsuspend.call(state));
	}
	function insertStylesheetIntoRoot(root, resource) {
		if (!(resource.state.loading & 4)) {
			var precedences = precedencesByRoot.get(root);
			if (precedences) var last = precedences.get(null);
			else {
				precedences = /* @__PURE__ */ new Map();
				precedencesByRoot.set(root, precedences);
				for (var nodes = root.querySelectorAll("link[data-precedence],style[data-precedence]"), i = 0; i < nodes.length; i++) {
					var node = nodes[i];
					if ("LINK" === node.nodeName || "not all" !== node.getAttribute("media")) precedences.set(node.dataset.precedence, node), last = node;
				}
				last && precedences.set(null, last);
			}
			nodes = resource.instance;
			node = nodes.getAttribute("data-precedence");
			i = precedences.get(node) || last;
			i === last && precedences.set(null, nodes);
			precedences.set(node, nodes);
			this.count++;
			last = onUnsuspend.bind(this);
			nodes.addEventListener("load", last);
			nodes.addEventListener("error", last);
			i ? i.parentNode.insertBefore(nodes, i.nextSibling) : (root = 9 === root.nodeType ? root.head : root, root.insertBefore(nodes, root.firstChild));
			resource.state.loading |= 4;
		}
	}
	var HostTransitionContext = {
		$$typeof: REACT_CONTEXT_TYPE,
		Provider: null,
		Consumer: null,
		_currentValue: sharedNotPendingObject,
		_currentValue2: sharedNotPendingObject,
		_threadCount: 0
	};
	function FiberRootNode(containerInfo, tag, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState) {
		this.tag = 1;
		this.containerInfo = containerInfo;
		this.pingCache = this.current = this.pendingChildren = null;
		this.timeoutHandle = -1;
		this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null;
		this.callbackPriority = 0;
		this.expirationTimes = createLaneMap(-1);
		this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0;
		this.entanglements = createLaneMap(0);
		this.hiddenUpdates = createLaneMap(null);
		this.identifierPrefix = identifierPrefix;
		this.onUncaughtError = onUncaughtError;
		this.onCaughtError = onCaughtError;
		this.onRecoverableError = onRecoverableError;
		this.pooledCache = null;
		this.pooledCacheLanes = 0;
		this.formState = formState;
		this.transitionTypes = null;
		this.incompleteTransitions = /* @__PURE__ */ new Map();
	}
	function createFiberRoot(containerInfo, tag, hydrate, initialChildren, hydrationCallbacks, isStrictMode, identifierPrefix, formState, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator) {
		containerInfo = new FiberRootNode(containerInfo, tag, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState);
		tag = 1;
		!0 === isStrictMode && (tag |= 24);
		isStrictMode = createFiberImplClass(3, null, null, tag);
		containerInfo.current = isStrictMode;
		isStrictMode.stateNode = containerInfo;
		tag = createCache();
		tag.refCount++;
		containerInfo.pooledCache = tag;
		tag.refCount++;
		isStrictMode.memoizedState = {
			element: initialChildren,
			isDehydrated: hydrate,
			cache: tag
		};
		initializeUpdateQueue(isStrictMode);
		return containerInfo;
	}
	function getContextForSubtree(parentComponent) {
		if (!parentComponent) return emptyContextObject;
		parentComponent = emptyContextObject;
		return parentComponent;
	}
	function updateContainerImpl(rootFiber, lane, element, container, parentComponent, callback) {
		parentComponent = getContextForSubtree(parentComponent);
		null === container.context ? container.context = parentComponent : container.pendingContext = parentComponent;
		container = createUpdate(lane);
		container.payload = { element };
		callback = void 0 === callback ? null : callback;
		null !== callback && (container.callback = callback);
		element = enqueueUpdate(rootFiber, container, lane);
		null !== element && (scheduleUpdateOnFiber(element, rootFiber, lane), entangleTransitions(element, rootFiber, lane));
	}
	function markRetryLaneImpl(fiber, retryLane) {
		fiber = fiber.memoizedState;
		if (null !== fiber && null !== fiber.dehydrated) {
			var a = fiber.retryLane;
			fiber.retryLane = 0 !== a && a < retryLane ? a : retryLane;
		}
	}
	function markRetryLaneIfNotHydrated(fiber, retryLane) {
		markRetryLaneImpl(fiber, retryLane);
		(fiber = fiber.alternate) && markRetryLaneImpl(fiber, retryLane);
	}
	function attemptContinuousHydration(fiber) {
		if (13 === fiber.tag || 31 === fiber.tag) {
			var root = enqueueConcurrentRenderForLane(fiber, 67108864);
			null !== root && scheduleUpdateOnFiber(root, fiber, 67108864);
			markRetryLaneIfNotHydrated(fiber, 67108864);
		}
	}
	function attemptHydrationAtCurrentPriority(fiber) {
		if (13 === fiber.tag || 31 === fiber.tag) {
			var lane = requestUpdateLane();
			lane = getBumpedLaneForHydrationByLane(lane);
			var root = enqueueConcurrentRenderForLane(fiber, lane);
			null !== root && scheduleUpdateOnFiber(root, fiber, lane);
			markRetryLaneIfNotHydrated(fiber, lane);
		}
	}
	var _enabled = !0;
	function dispatchDiscreteEvent(domEventName, eventSystemFlags, container, nativeEvent) {
		var prevTransition = ReactSharedInternals.T;
		ReactSharedInternals.T = null;
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 2, dispatchEvent(domEventName, eventSystemFlags, container, nativeEvent);
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition;
		}
	}
	function dispatchContinuousEvent(domEventName, eventSystemFlags, container, nativeEvent) {
		var prevTransition = ReactSharedInternals.T;
		ReactSharedInternals.T = null;
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 8, dispatchEvent(domEventName, eventSystemFlags, container, nativeEvent);
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition;
		}
	}
	function dispatchEvent(domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		if (_enabled) {
			var blockedOn = findInstanceBlockingEvent(nativeEvent);
			if (null === blockedOn) dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, return_targetInst, targetContainer), clearIfContinuousEvent(domEventName, nativeEvent);
			else if (queueIfContinuousEvent(blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent)) nativeEvent.stopPropagation();
			else if (clearIfContinuousEvent(domEventName, nativeEvent), eventSystemFlags & 4 && -1 < discreteReplayableEvents.indexOf(domEventName)) {
				for (; null !== blockedOn;) {
					var fiber = getInstanceFromNode(blockedOn);
					if (null !== fiber) switch (fiber.tag) {
						case 3:
							fiber = fiber.stateNode;
							if (fiber.current.memoizedState.isDehydrated) {
								var lanes = getHighestPriorityLanes(fiber.pendingLanes);
								if (0 !== lanes) {
									var root = fiber;
									root.pendingLanes |= 2;
									for (root.entangledLanes |= 2; lanes;) {
										var lane = 1 << 31 - clz32(lanes);
										root.entanglements[1] |= lane;
										lanes &= ~lane;
									}
									ensureRootIsScheduled(fiber);
									0 === (executionContext & 6) && (workInProgressRootRenderTargetTime = now() + 500, flushSyncWorkAcrossRoots_impl(0, !1));
								}
							}
							break;
						case 31:
						case 13: root = enqueueConcurrentRenderForLane(fiber, 2), null !== root && scheduleUpdateOnFiber(root, fiber, 2), flushSyncWork$1(), markRetryLaneIfNotHydrated(fiber, 2);
					}
					fiber = findInstanceBlockingEvent(nativeEvent);
					null === fiber && dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, return_targetInst, targetContainer);
					if (fiber === blockedOn) break;
					blockedOn = fiber;
				}
				null !== blockedOn && nativeEvent.stopPropagation();
			} else dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, null, targetContainer);
		}
	}
	function findInstanceBlockingEvent(nativeEvent) {
		nativeEvent = getEventTarget(nativeEvent);
		return findInstanceBlockingTarget(nativeEvent);
	}
	var return_targetInst = null;
	function findInstanceBlockingTarget(targetNode) {
		return_targetInst = null;
		targetNode = getClosestInstanceFromNode(targetNode);
		if (null !== targetNode) {
			var nearestMounted = getNearestMountedFiber(targetNode);
			if (null === nearestMounted) targetNode = null;
			else {
				var tag = nearestMounted.tag;
				if (13 === tag) {
					targetNode = getSuspenseInstanceFromFiber(nearestMounted);
					if (null !== targetNode) return targetNode;
					targetNode = null;
				} else if (31 === tag) {
					targetNode = getActivityInstanceFromFiber(nearestMounted);
					if (null !== targetNode) return targetNode;
					targetNode = null;
				} else if (3 === tag) {
					if (nearestMounted.stateNode.current.memoizedState.isDehydrated) return 3 === nearestMounted.tag ? nearestMounted.stateNode.containerInfo : null;
					targetNode = null;
				} else nearestMounted !== targetNode && (targetNode = null);
			}
		}
		return_targetInst = targetNode;
		return null;
	}
	function getEventPriority(domEventName) {
		switch (domEventName) {
			case "beforetoggle":
			case "cancel":
			case "click":
			case "close":
			case "contextmenu":
			case "copy":
			case "cut":
			case "auxclick":
			case "dblclick":
			case "dragend":
			case "dragstart":
			case "drop":
			case "focusin":
			case "focusout":
			case "input":
			case "invalid":
			case "keydown":
			case "keypress":
			case "keyup":
			case "mousedown":
			case "mouseup":
			case "paste":
			case "pause":
			case "play":
			case "pointercancel":
			case "pointerdown":
			case "pointerup":
			case "ratechange":
			case "reset":
			case "seeked":
			case "submit":
			case "toggle":
			case "touchcancel":
			case "touchend":
			case "touchstart":
			case "volumechange":
			case "change":
			case "selectionchange":
			case "textInput":
			case "compositionstart":
			case "compositionend":
			case "compositionupdate":
			case "beforeblur":
			case "afterblur":
			case "beforeinput":
			case "blur":
			case "fullscreenchange":
			case "fullscreenerror":
			case "focus":
			case "hashchange":
			case "popstate":
			case "select":
			case "selectstart": return 2;
			case "drag":
			case "dragenter":
			case "dragexit":
			case "dragleave":
			case "dragover":
			case "mousemove":
			case "mouseout":
			case "mouseover":
			case "pointermove":
			case "pointerout":
			case "pointerover":
			case "resize":
			case "scroll":
			case "touchmove":
			case "wheel":
			case "mouseenter":
			case "mouseleave":
			case "pointerenter":
			case "pointerleave": return 8;
			case "message": switch (getCurrentPriorityLevel()) {
				case ImmediatePriority: return 2;
				case UserBlockingPriority: return 8;
				case NormalPriority$1:
				case LowPriority: return 32;
				case IdlePriority: return 268435456;
				default: return 32;
			}
			default: return 32;
		}
	}
	var hasScheduledReplayAttempt = !1;
	var queuedFocus = null;
	var queuedDrag = null;
	var queuedMouse = null;
	var queuedPointers = /* @__PURE__ */ new Map();
	var queuedPointerCaptures = /* @__PURE__ */ new Map();
	var queuedExplicitHydrationTargets = [];
	var discreteReplayableEvents = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
	function clearIfContinuousEvent(domEventName, nativeEvent) {
		switch (domEventName) {
			case "focusin":
			case "focusout":
				queuedFocus = null;
				break;
			case "dragenter":
			case "dragleave":
				queuedDrag = null;
				break;
			case "mouseover":
			case "mouseout":
				queuedMouse = null;
				break;
			case "pointerover":
			case "pointerout":
				queuedPointers.delete(nativeEvent.pointerId);
				break;
			case "gotpointercapture":
			case "lostpointercapture": queuedPointerCaptures.delete(nativeEvent.pointerId);
		}
	}
	function accumulateOrCreateContinuousQueuedReplayableEvent(existingQueuedEvent, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		if (null === existingQueuedEvent || existingQueuedEvent.nativeEvent !== nativeEvent) return existingQueuedEvent = {
			blockedOn,
			domEventName,
			eventSystemFlags,
			nativeEvent,
			targetContainers: [targetContainer]
		}, null !== blockedOn && (blockedOn = getInstanceFromNode(blockedOn), null !== blockedOn && attemptContinuousHydration(blockedOn)), existingQueuedEvent;
		existingQueuedEvent.eventSystemFlags |= eventSystemFlags;
		blockedOn = existingQueuedEvent.targetContainers;
		null !== targetContainer && -1 === blockedOn.indexOf(targetContainer) && blockedOn.push(targetContainer);
		return existingQueuedEvent;
	}
	function queueIfContinuousEvent(blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		switch (domEventName) {
			case "focusin": return queuedFocus = accumulateOrCreateContinuousQueuedReplayableEvent(queuedFocus, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "dragenter": return queuedDrag = accumulateOrCreateContinuousQueuedReplayableEvent(queuedDrag, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "mouseover": return queuedMouse = accumulateOrCreateContinuousQueuedReplayableEvent(queuedMouse, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "pointerover":
				var pointerId = nativeEvent.pointerId;
				queuedPointers.set(pointerId, accumulateOrCreateContinuousQueuedReplayableEvent(queuedPointers.get(pointerId) || null, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent));
				return !0;
			case "gotpointercapture": return pointerId = nativeEvent.pointerId, queuedPointerCaptures.set(pointerId, accumulateOrCreateContinuousQueuedReplayableEvent(queuedPointerCaptures.get(pointerId) || null, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent)), !0;
		}
		return !1;
	}
	function attemptExplicitHydrationTarget(queuedTarget) {
		var targetInst = getClosestInstanceFromNode(queuedTarget.target);
		if (null !== targetInst) {
			var nearestMounted = getNearestMountedFiber(targetInst);
			if (null !== nearestMounted) {
				if (targetInst = nearestMounted.tag, 13 === targetInst) {
					if (targetInst = getSuspenseInstanceFromFiber(nearestMounted), null !== targetInst) {
						queuedTarget.blockedOn = targetInst;
						runWithPriority(queuedTarget.priority, function() {
							attemptHydrationAtCurrentPriority(nearestMounted);
						});
						return;
					}
				} else if (31 === targetInst) {
					if (targetInst = getActivityInstanceFromFiber(nearestMounted), null !== targetInst) {
						queuedTarget.blockedOn = targetInst;
						runWithPriority(queuedTarget.priority, function() {
							attemptHydrationAtCurrentPriority(nearestMounted);
						});
						return;
					}
				} else if (3 === targetInst && nearestMounted.stateNode.current.memoizedState.isDehydrated) {
					queuedTarget.blockedOn = 3 === nearestMounted.tag ? nearestMounted.stateNode.containerInfo : null;
					return;
				}
			}
		}
		queuedTarget.blockedOn = null;
	}
	function attemptReplayContinuousQueuedEvent(queuedEvent) {
		if (null !== queuedEvent.blockedOn) return !1;
		for (var targetContainers = queuedEvent.targetContainers; 0 < targetContainers.length;) {
			var nextBlockedOn = findInstanceBlockingEvent(queuedEvent.nativeEvent);
			if (null === nextBlockedOn) {
				nextBlockedOn = queuedEvent.nativeEvent;
				var nativeEventClone = new nextBlockedOn.constructor(nextBlockedOn.type, nextBlockedOn);
				currentReplayingEvent = nativeEventClone;
				nextBlockedOn.target.dispatchEvent(nativeEventClone);
				currentReplayingEvent = null;
			} else return targetContainers = getInstanceFromNode(nextBlockedOn), null !== targetContainers && attemptContinuousHydration(targetContainers), queuedEvent.blockedOn = nextBlockedOn, !1;
			targetContainers.shift();
		}
		return !0;
	}
	function attemptReplayContinuousQueuedEventInMap(queuedEvent, key, map) {
		attemptReplayContinuousQueuedEvent(queuedEvent) && map.delete(key);
	}
	function replayUnblockedEvents() {
		hasScheduledReplayAttempt = !1;
		null !== queuedFocus && attemptReplayContinuousQueuedEvent(queuedFocus) && (queuedFocus = null);
		null !== queuedDrag && attemptReplayContinuousQueuedEvent(queuedDrag) && (queuedDrag = null);
		null !== queuedMouse && attemptReplayContinuousQueuedEvent(queuedMouse) && (queuedMouse = null);
		queuedPointers.forEach(attemptReplayContinuousQueuedEventInMap);
		queuedPointerCaptures.forEach(attemptReplayContinuousQueuedEventInMap);
	}
	function scheduleCallbackIfUnblocked(queuedEvent, unblocked) {
		queuedEvent.blockedOn === unblocked && (queuedEvent.blockedOn = null, hasScheduledReplayAttempt || (hasScheduledReplayAttempt = !0, Scheduler.unstable_scheduleCallback(Scheduler.unstable_NormalPriority, replayUnblockedEvents)));
	}
	var lastScheduledReplayQueue = null;
	function scheduleReplayQueueIfNeeded(formReplayingQueue) {
		lastScheduledReplayQueue !== formReplayingQueue && (lastScheduledReplayQueue = formReplayingQueue, Scheduler.unstable_scheduleCallback(Scheduler.unstable_NormalPriority, function() {
			lastScheduledReplayQueue === formReplayingQueue && (lastScheduledReplayQueue = null);
			for (var i = 0; i < formReplayingQueue.length; i += 3) {
				var form = formReplayingQueue[i], submitterOrAction = formReplayingQueue[i + 1], formData = formReplayingQueue[i + 2];
				if ("function" !== typeof submitterOrAction) if (null === findInstanceBlockingTarget(submitterOrAction || form)) continue;
				else break;
				var formInst = getInstanceFromNode(form);
				null !== formInst && (formReplayingQueue.splice(i, 3), i -= 3, startHostTransition(formInst, {
					pending: !0,
					data: formData,
					method: form.method,
					action: submitterOrAction
				}, submitterOrAction, formData));
			}
		}));
	}
	function retryIfBlockedOn(unblocked) {
		function unblock(queuedEvent) {
			return scheduleCallbackIfUnblocked(queuedEvent, unblocked);
		}
		null !== queuedFocus && scheduleCallbackIfUnblocked(queuedFocus, unblocked);
		null !== queuedDrag && scheduleCallbackIfUnblocked(queuedDrag, unblocked);
		null !== queuedMouse && scheduleCallbackIfUnblocked(queuedMouse, unblocked);
		queuedPointers.forEach(unblock);
		queuedPointerCaptures.forEach(unblock);
		for (var i = 0; i < queuedExplicitHydrationTargets.length; i++) {
			var queuedTarget = queuedExplicitHydrationTargets[i];
			queuedTarget.blockedOn === unblocked && (queuedTarget.blockedOn = null);
		}
		for (; 0 < queuedExplicitHydrationTargets.length && (i = queuedExplicitHydrationTargets[0], null === i.blockedOn);) attemptExplicitHydrationTarget(i), null === i.blockedOn && queuedExplicitHydrationTargets.shift();
		i = (unblocked.ownerDocument || unblocked).$$reactFormReplay;
		if (null != i) for (queuedTarget = 0; queuedTarget < i.length; queuedTarget += 3) {
			var form = i[queuedTarget], submitterOrAction = i[queuedTarget + 1], formProps = form[internalPropsKey] || null;
			if ("function" === typeof submitterOrAction) formProps || scheduleReplayQueueIfNeeded(i);
			else if (formProps) {
				var action = null;
				if (submitterOrAction && submitterOrAction.hasAttribute("formAction")) {
					if (form = submitterOrAction, formProps = submitterOrAction[internalPropsKey] || null) action = formProps.formAction;
					else if (null !== findInstanceBlockingTarget(form)) continue;
				} else action = formProps.action;
				"function" === typeof action ? i[queuedTarget + 1] = action : (i.splice(queuedTarget, 3), queuedTarget -= 3);
				scheduleReplayQueueIfNeeded(i);
			}
		}
	}
	function defaultOnDefaultTransitionIndicator() {
		function handleNavigate(event) {
			event.canIntercept && "react-transition" === event.info && event.intercept({
				handler: function() {
					return new Promise(function(resolve) {
						return pendingResolve = resolve;
					});
				},
				focusReset: "manual",
				scroll: "manual"
			});
		}
		function handleNavigateComplete() {
			null !== pendingResolve && (pendingResolve(), pendingResolve = null);
			isCancelled || setTimeout(startFakeNavigation, 20);
		}
		function startFakeNavigation() {
			if (!isCancelled && !navigation.transition) {
				var currentEntry = navigation.currentEntry;
				currentEntry && null != currentEntry.url && navigation.navigate(currentEntry.url, {
					state: currentEntry.getState(),
					info: "react-transition",
					history: "replace"
				});
			}
		}
		if ("object" === typeof navigation) {
			var isCancelled = !1, pendingResolve = null;
			navigation.addEventListener("navigate", handleNavigate);
			navigation.addEventListener("navigatesuccess", handleNavigateComplete);
			navigation.addEventListener("navigateerror", handleNavigateComplete);
			setTimeout(startFakeNavigation, 100);
			return function() {
				isCancelled = !0;
				navigation.removeEventListener("navigate", handleNavigate);
				navigation.removeEventListener("navigatesuccess", handleNavigateComplete);
				navigation.removeEventListener("navigateerror", handleNavigateComplete);
				null !== pendingResolve && (pendingResolve(), pendingResolve = null);
			};
		}
	}
	function ReactDOMRoot(internalRoot) {
		this._internalRoot = internalRoot;
	}
	ReactDOMHydrationRoot.prototype.render = ReactDOMRoot.prototype.render = function(children) {
		var root = this._internalRoot;
		if (null === root) throw Error(formatProdErrorMessage(409));
		updateContainerImpl(root.current, requestUpdateLane(), children, root, null, null);
	};
	ReactDOMHydrationRoot.prototype.unmount = ReactDOMRoot.prototype.unmount = function() {
		var root = this._internalRoot;
		if (null !== root) {
			this._internalRoot = null;
			var container = root.containerInfo;
			updateContainerImpl(root.current, 2, null, root, null, null);
			flushSyncWork$1();
			container[internalContainerInstanceKey] = null;
		}
	};
	function ReactDOMHydrationRoot(internalRoot) {
		this._internalRoot = internalRoot;
	}
	ReactDOMHydrationRoot.prototype.unstable_scheduleHydration = function(target) {
		if (target) {
			var updatePriority = resolveUpdatePriority();
			target = {
				blockedOn: null,
				target,
				priority: updatePriority
			};
			for (var i = 0; i < queuedExplicitHydrationTargets.length && 0 !== updatePriority && updatePriority < queuedExplicitHydrationTargets[i].priority; i++);
			queuedExplicitHydrationTargets.splice(i, 0, target);
			0 === i && attemptExplicitHydrationTarget(target);
		}
	};
	var isomorphicReactPackageVersion$jscomp$inline_2043 = React.version;
	if ("19.3.1" !== isomorphicReactPackageVersion$jscomp$inline_2043) throw Error(formatProdErrorMessage(527, isomorphicReactPackageVersion$jscomp$inline_2043, "19.3.1"));
	ReactDOMSharedInternals.findDOMNode = function(componentOrElement) {
		var fiber = componentOrElement._reactInternals;
		if (void 0 === fiber) {
			if ("function" === typeof componentOrElement.render) throw Error(formatProdErrorMessage(188));
			componentOrElement = Object.keys(componentOrElement).join(",");
			throw Error(formatProdErrorMessage(268, componentOrElement));
		}
		componentOrElement = findCurrentFiberUsingSlowPath(fiber);
		componentOrElement = null !== componentOrElement ? findCurrentHostFiberImpl(componentOrElement) : null;
		componentOrElement = null === componentOrElement ? null : componentOrElement.stateNode;
		return componentOrElement;
	};
	var internals$jscomp$inline_2586 = {
		bundleType: 0,
		version: "19.3.1",
		rendererPackageName: "react-dom",
		currentDispatcherRef: ReactSharedInternals,
		reconcilerVersion: "19.3.1"
	};
	if ("undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__) {
		var hook$jscomp$inline_2587 = __REACT_DEVTOOLS_GLOBAL_HOOK__;
		if (!hook$jscomp$inline_2587.isDisabled && hook$jscomp$inline_2587.supportsFiber) try {
			rendererID = hook$jscomp$inline_2587.inject(internals$jscomp$inline_2586), injectedHook = hook$jscomp$inline_2587;
		} catch (err) {}
	}
	exports.createRoot = function(container, options) {
		if (!isValidContainer(container)) throw Error(formatProdErrorMessage(299));
		var isStrictMode = !1, identifierPrefix = "", onUncaughtError = defaultOnUncaughtError, onCaughtError = defaultOnCaughtError, onRecoverableError = defaultOnRecoverableError;
		null !== options && void 0 !== options && (!0 === options.unstable_strictMode && (isStrictMode = !0), void 0 !== options.identifierPrefix && (identifierPrefix = options.identifierPrefix), void 0 !== options.onUncaughtError && (onUncaughtError = options.onUncaughtError), void 0 !== options.onCaughtError && (onCaughtError = options.onCaughtError), void 0 !== options.onRecoverableError && (onRecoverableError = options.onRecoverableError));
		options = createFiberRoot(container, 1, !1, null, null, isStrictMode, identifierPrefix, null, onUncaughtError, onCaughtError, onRecoverableError, defaultOnDefaultTransitionIndicator);
		container[internalContainerInstanceKey] = options.current;
		listenToAllSupportedEvents(container);
		return new ReactDOMRoot(options);
	};
}));
// node_modules/react-dom/client.js
var require_client = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	function checkDCE() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") return;
		try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
		} catch (err) {
			console.error(err);
		}
	}
	checkDCE();
	module.exports = require_react_dom_client_production();
}));
// node_modules/lucide-react/dist/esm/shared/src/utils.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var toKebabCase = (string) => string.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
var toCamelCase = (string) => string.replace(/^([A-Z])|[\s-_]+(\w)/g, (match, p1, p2) => p2 ? p2.toUpperCase() : p1.toLowerCase());
var toPascalCase = (string) => {
	const camelCase = toCamelCase(string);
	return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};
var mergeClasses = (...classes) => classes.filter((className, index, array) => {
	return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();
var hasA11yProp = (props) => {
	for (const prop in props) if (prop.startsWith("aria-") || prop === "role" || prop === "title") return true;
};
// node_modules/lucide-react/dist/esm/defaultAttributes.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var defaultAttributes = {
	xmlns: "http://www.w3.org/2000/svg",
	width: 24,
	height: 24,
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 2,
	strokeLinecap: "round",
	strokeLinejoin: "round"
};
// node_modules/lucide-react/dist/esm/Icon.js
var import_react = require_react();
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Icon = import_react.forwardRef(({ color = "currentColor", size = 24, strokeWidth = 2, absoluteStrokeWidth, className = "", children, iconNode, ...rest }, ref) => import_react.createElement("svg", {
	ref,
	...defaultAttributes,
	width: size,
	height: size,
	stroke: color,
	strokeWidth: absoluteStrokeWidth ? Number(strokeWidth) * 24 / Number(size) : strokeWidth,
	className: mergeClasses("lucide", className),
	...!children && !hasA11yProp(rest) && { "aria-hidden": "true" },
	...rest
}, [...iconNode.map(([tag, attrs]) => import_react.createElement(tag, attrs)), ...Array.isArray(children) ? children : [children]]));
// node_modules/lucide-react/dist/esm/createLucideIcon.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var createLucideIcon = (iconName, iconNode) => {
	const Component = import_react.forwardRef(({ className, ...props }, ref) => import_react.createElement(Icon, {
		ref,
		iconNode,
		className: mergeClasses(`lucide-${toKebabCase(toPascalCase(iconName))}`, `lucide-${iconName}`, className),
		...props
	}));
	Component.displayName = toPascalCase(iconName);
	return Component;
};
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowLeft = createLucideIcon("arrow-left", [["path", {
	d: "m12 19-7-7 7-7",
	key: "1l729n"
}], ["path", {
	d: "M19 12H5",
	key: "x3x0zl"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowRightLeft = createLucideIcon("arrow-right-left", [
	["path", {
		d: "m16 3 4 4-4 4",
		key: "1x1c3m"
	}],
	["path", {
		d: "M20 7H4",
		key: "zbl0bi"
	}],
	["path", {
		d: "m8 21-4-4 4-4",
		key: "h9nckh"
	}],
	["path", {
		d: "M4 17h16",
		key: "g4d7ey"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowUpRight = createLucideIcon("arrow-up-right", [["path", {
	d: "M7 7h10v10",
	key: "1tivn9"
}], ["path", {
	d: "M7 17 17 7",
	key: "1vkiza"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Bell = createLucideIcon("bell", [["path", {
	d: "M10.268 21a2 2 0 0 0 3.464 0",
	key: "vwvbt9"
}], ["path", {
	d: "M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326",
	key: "11g9vi"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var BookOpen = createLucideIcon("book-open", [["path", {
	d: "M12 7v14",
	key: "1akyts"
}], ["path", {
	d: "M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",
	key: "ruj8y"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CalendarSync = createLucideIcon("calendar-sync", [
	["path", {
		d: "M11 10v4h4",
		key: "172dkj"
	}],
	["path", {
		d: "m11 14 1.535-1.605a5 5 0 0 1 8 1.5",
		key: "vu0qm5"
	}],
	["path", {
		d: "M16 2v4",
		key: "4m81vk"
	}],
	["path", {
		d: "m21 18-1.535 1.605a5 5 0 0 1-8-1.5",
		key: "1qgeyt"
	}],
	["path", {
		d: "M21 22v-4h-4",
		key: "hrummi"
	}],
	["path", {
		d: "M21 8.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4.3",
		key: "mctw84"
	}],
	["path", {
		d: "M3 10h4",
		key: "1el30a"
	}],
	["path", {
		d: "M8 2v4",
		key: "1cmpym"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Calendar = createLucideIcon("calendar", [
	["path", {
		d: "M8 2v4",
		key: "1cmpym"
	}],
	["path", {
		d: "M16 2v4",
		key: "4m81vk"
	}],
	["rect", {
		width: "18",
		height: "18",
		x: "3",
		y: "4",
		rx: "2",
		key: "1hopcy"
	}],
	["path", {
		d: "M3 10h18",
		key: "8toen8"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Check = createLucideIcon("check", [["path", {
	d: "M20 6 9 17l-5-5",
	key: "1gmf2c"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ChevronDown = createLucideIcon("chevron-down", [["path", {
	d: "m6 9 6 6 6-6",
	key: "qrunsl"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Copy = createLucideIcon("copy", [["rect", {
	width: "14",
	height: "14",
	x: "8",
	y: "8",
	rx: "2",
	ry: "2",
	key: "17jyea"
}], ["path", {
	d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
	key: "zix9uf"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CreditCard = createLucideIcon("credit-card", [["rect", {
	width: "20",
	height: "14",
	x: "2",
	y: "5",
	rx: "2",
	key: "ynyp8z"
}], ["line", {
	x1: "2",
	x2: "22",
	y1: "10",
	y2: "10",
	key: "1b3vmo"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Download = createLucideIcon("download", [
	["path", {
		d: "M12 15V3",
		key: "m9g1x1"
	}],
	["path", {
		d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
		key: "ih7n3h"
	}],
	["path", {
		d: "m7 10 5 5 5-5",
		key: "brsn70"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FileSpreadsheet = createLucideIcon("file-spreadsheet", [
	["path", {
		d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",
		key: "1rqfz7"
	}],
	["path", {
		d: "M14 2v4a2 2 0 0 0 2 2h4",
		key: "tnqrlb"
	}],
	["path", {
		d: "M8 13h2",
		key: "yr2amv"
	}],
	["path", {
		d: "M14 13h2",
		key: "un5t4a"
	}],
	["path", {
		d: "M8 17h2",
		key: "2yhykz"
	}],
	["path", {
		d: "M14 17h2",
		key: "10kma7"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var History = createLucideIcon("history", [
	["path", {
		d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
		key: "1357e3"
	}],
	["path", {
		d: "M3 3v5h5",
		key: "1xhq8a"
	}],
	["path", {
		d: "M12 7v5l4 2",
		key: "1fdv2h"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var House = createLucideIcon("house", [["path", {
	d: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",
	key: "5wwlr5"
}], ["path", {
	d: "M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
	key: "r6nss1"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ImagePlus = createLucideIcon("image-plus", [
	["path", {
		d: "M16 5h6",
		key: "1vod17"
	}],
	["path", {
		d: "M19 2v6",
		key: "4bpg5p"
	}],
	["path", {
		d: "M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5",
		key: "1ue2ih"
	}],
	["path", {
		d: "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21",
		key: "1xmnt7"
	}],
	["circle", {
		cx: "9",
		cy: "9",
		r: "2",
		key: "af1f0g"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Layers = createLucideIcon("layers", [
	["path", {
		d: "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",
		key: "zw3jo"
	}],
	["path", {
		d: "M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",
		key: "1wduqc"
	}],
	["path", {
		d: "M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",
		key: "kqbvx6"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var MessageSquare = createLucideIcon("message-square", [["path", {
	d: "M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z",
	key: "18887p"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var PenLine = createLucideIcon("pen-line", [["path", {
	d: "M13 21h8",
	key: "1jsn5i"
}], ["path", {
	d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
	key: "1a8usu"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Phone = createLucideIcon("phone", [["path", {
	d: "M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384",
	key: "9njp5v"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Plus = createLucideIcon("plus", [["path", {
	d: "M5 12h14",
	key: "1ays0h"
}], ["path", {
	d: "M12 5v14",
	key: "s699le"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Power = createLucideIcon("power", [["path", {
	d: "M12 2v10",
	key: "mnfbl"
}], ["path", {
	d: "M18.4 6.6a9 9 0 1 1-12.77.04",
	key: "obofu9"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Printer = createLucideIcon("printer", [
	["path", {
		d: "M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2",
		key: "143wyd"
	}],
	["path", {
		d: "M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6",
		key: "1itne7"
	}],
	["rect", {
		x: "6",
		y: "14",
		width: "12",
		height: "8",
		rx: "1",
		key: "1ue0tg"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Receipt = createLucideIcon("receipt", [
	["path", {
		d: "M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z",
		key: "q3az6g"
	}],
	["path", {
		d: "M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8",
		key: "1h4pet"
	}],
	["path", {
		d: "M12 17.5v-11",
		key: "1jc1ny"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Save = createLucideIcon("save", [
	["path", {
		d: "M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",
		key: "1c8476"
	}],
	["path", {
		d: "M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7",
		key: "1ydtos"
	}],
	["path", {
		d: "M7 3v4a1 1 0 0 0 1 1h7",
		key: "t51u73"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Search = createLucideIcon("search", [["path", {
	d: "m21 21-4.34-4.34",
	key: "14j7rj"
}], ["circle", {
	cx: "11",
	cy: "11",
	r: "8",
	key: "4ej97u"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Settings = createLucideIcon("settings", [["path", {
	d: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915",
	key: "1i5ecw"
}], ["circle", {
	cx: "12",
	cy: "12",
	r: "3",
	key: "1v7zrd"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Smartphone = createLucideIcon("smartphone", [["rect", {
	width: "14",
	height: "20",
	x: "5",
	y: "2",
	rx: "2",
	ry: "2",
	key: "1yt0o3"
}], ["path", {
	d: "M12 18h.01",
	key: "mhygvu"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Trash2 = createLucideIcon("trash-2", [
	["path", {
		d: "M10 11v6",
		key: "nco0om"
	}],
	["path", {
		d: "M14 11v6",
		key: "outv1u"
	}],
	["path", {
		d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",
		key: "miytrc"
	}],
	["path", {
		d: "M3 6h18",
		key: "d0wm0j"
	}],
	["path", {
		d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
		key: "e791ji"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var TriangleAlert = createLucideIcon("triangle-alert", [
	["path", {
		d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",
		key: "wmoenq"
	}],
	["path", {
		d: "M12 9v4",
		key: "juzpu7"
	}],
	["path", {
		d: "M12 17h.01",
		key: "p32p05"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Upload = createLucideIcon("upload", [
	["path", {
		d: "M12 3v12",
		key: "1x0j5s"
	}],
	["path", {
		d: "m17 8-5-5-5 5",
		key: "7q97r8"
	}],
	["path", {
		d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
		key: "ih7n3h"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var UserCheck = createLucideIcon("user-check", [
	["path", {
		d: "m16 11 2 2 4-4",
		key: "9rsbq5"
	}],
	["path", {
		d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",
		key: "1yyitq"
	}],
	["circle", {
		cx: "9",
		cy: "7",
		r: "4",
		key: "nufk8"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var UserPlus = createLucideIcon("user-plus", [
	["path", {
		d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",
		key: "1yyitq"
	}],
	["circle", {
		cx: "9",
		cy: "7",
		r: "4",
		key: "nufk8"
	}],
	["line", {
		x1: "19",
		x2: "19",
		y1: "8",
		y2: "14",
		key: "1bvyxn"
	}],
	["line", {
		x1: "22",
		x2: "16",
		y1: "11",
		y2: "11",
		key: "1shjgl"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Users = createLucideIcon("users", [
	["path", {
		d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",
		key: "1yyitq"
	}],
	["path", {
		d: "M16 3.128a4 4 0 0 1 0 7.744",
		key: "16gr8j"
	}],
	["path", {
		d: "M22 21v-2a4 4 0 0 0-3-3.87",
		key: "kshegd"
	}],
	["circle", {
		cx: "9",
		cy: "7",
		r: "4",
		key: "nufk8"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Wallet = createLucideIcon("wallet", [["path", {
	d: "M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1",
	key: "18etb6"
}], ["path", {
	d: "M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4",
	key: "xoc0q4"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var WifiOff = createLucideIcon("wifi-off", [
	["path", {
		d: "M12 20h.01",
		key: "zekei9"
	}],
	["path", {
		d: "M8.5 16.429a5 5 0 0 1 7 0",
		key: "1bycff"
	}],
	["path", {
		d: "M5 12.859a10 10 0 0 1 5.17-2.69",
		key: "1dl1wf"
	}],
	["path", {
		d: "M19 12.859a10 10 0 0 0-2.007-1.523",
		key: "4k23kn"
	}],
	["path", {
		d: "M2 8.82a15 15 0 0 1 4.177-2.643",
		key: "1grhjp"
	}],
	["path", {
		d: "M22 8.82a15 15 0 0 0-11.288-3.764",
		key: "z3jwby"
	}],
	["path", {
		d: "m2 2 20 20",
		key: "1ooewy"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var X = createLucideIcon("x", [["path", {
	d: "M18 6 6 18",
	key: "1bl5f8"
}], ["path", {
	d: "m6 6 12 12",
	key: "d8bk6v"
}]]);
// src/data/coachingData.ts
var import_client = require_client();
var APP_NAME_BN = "হিসাবি";
var APP_NAME_EN = "Hishabi";
var APP_VERSION = "1.0.0";
var STORAGE_KEY = "hishabi_coaching_db_v2";
var LEGACY_STORAGE_KEYS = ["pratyay_coaching_db_v1"];
var DEFAULT_SMS_TEMPLATE = "আসসালামু আলাইকুম {guardianName}। {centerName} থেকে জানানো যাচ্ছে যে, {studentName} ({className}, {batchName})-এর {month} পর্যন্ত পূর্বের বকেয়া {previousDue}, চলতি মাসের বেতন বাকি {currentTuitionDue}, অন্যান্য ফি বাকি {otherFeeDue} এবং মোট পরিশোধযোগ্য {totalDue}। অনুগ্রহ করে সুবিধাজনক সময়ে পরিশোধ করবেন। যোগাযোগ: {phone}";
var OTHER_FEE_CATEGORIES = [
	"ভর্তি ফি",
	"পরীক্ষার ফি",
	"মাসিক টেস্ট ফি",
	"অর্ধ-বার্ষিক পরীক্ষা ফি",
	"বার্ষিক পরীক্ষা ফি",
	"শিট ফি",
	"স্টাডি ম্যাটেরিয়াল ফি",
	"স্পেশাল ক্লাস ফি",
	"কাস্টম ফি"
];
var EXPENSE_CATEGORIES = [
	"রুম ভাড়া",
	"শিক্ষক সম্মানী",
	"বিদ্যুৎ ও ইন্টারনেট",
	"প্রিন্ট ও শিট",
	"আপ্যায়ন ও অন্যান্য"
];
var MOBILE_PROVIDERS = [
	{
		id: "bKash",
		label: "bKash (বিকাশ)"
	},
	{
		id: "Nagad",
		label: "Nagad (নগদ)"
	},
	{
		id: "Rocket",
		label: "Rocket (রকেট)"
	},
	{
		id: "Other",
		label: "Other (অন্যান্য)"
	}
];
var AVATAR_TONES = [
	"#0F6B50",
	"#1D4ED8",
	"#B45309",
	"#0E5A6D",
	"#3730A3",
	"#047857",
	"#B91C1C"
];
var BN_FULL_MONTHS = [
	"জানুয়ারি",
	"ফেব্রুয়ারি",
	"মার্চ",
	"এপ্রিল",
	"মে",
	"জুন",
	"জুলাই",
	"আগস্ট",
	"সেপ্টেম্বর",
	"অক্টোবর",
	"নভেম্বর",
	"ডিসেম্বর"
];
var BN_DIGITS = [
	"০",
	"১",
	"২",
	"৩",
	"৪",
	"৫",
	"৬",
	"৭",
	"৮",
	"৯"
];
function toBnDigits(num) {
	return String(num).replace(/\d/g, (d) => BN_DIGITS[Number(d)] || d);
}
function getCurrentMonthLabelBn(date = /* @__PURE__ */ new Date()) {
	return `${BN_FULL_MONTHS[date.getMonth()] || BN_FULL_MONTHS[0]} ${toBnDigits(date.getFullYear())}`;
}
function buildMonthOptions(baseDate = /* @__PURE__ */ new Date()) {
	const options = [];
	for (let offset = -3; offset <= 5; offset += 1) {
		const d = new Date(baseDate.getFullYear(), baseDate.getMonth() + offset, 1);
		options.push(getCurrentMonthLabelBn(d));
	}
	return options;
}
var MONTH_OPTIONS = buildMonthOptions();
/**
* Clean empty database structure for first-time launch.
* Zero demo or sample records are ever seeded automatically.
*/
function createEmptyAppData() {
	return {
		version: 2,
		settings: {
			centerName: APP_NAME_BN,
			directorName: "",
			phone: "",
			address: "",
			activeMonthLabel: getCurrentMonthLabelBn(),
			receiptNote: "পেমেন্ট পরিশোধের জন্য ধন্যবাদ। রশিদটি সংরক্ষণ করুন।",
			smsTemplate: DEFAULT_SMS_TEMPLATE
		},
		classes: [],
		batches: [],
		students: [],
		otherFeeItems: [],
		payments: [],
		expenses: [],
		attendance: []
	};
}
// src/utils/coachingLogic.ts
var BN_MONTHS = [
	"জানু",
	"ফেব্রু",
	"মার্চ",
	"এপ্রিল",
	"মে",
	"জুন",
	"জুলাই",
	"আগস্ট",
	"সেপ্টে",
	"অক্টো",
	"নভে",
	"ডিসে"
];
function getTodayISO() {
	const now = /* @__PURE__ */ new Date();
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
function formatDateBn(iso) {
	const parts = iso.split("-");
	if (parts.length !== 3) return iso;
	const year = parts[0];
	const monthIdx = Number(parts[1]) - 1;
	return `${parts[2]} ${BN_MONTHS[monthIdx] || parts[1]} ${year}`;
}
function formatCurrency(amount) {
	const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
	return `${safe < 0 ? "-" : ""}৳ ${Math.abs(safe).toLocaleString("en-US")}`;
}
function getInitials(name) {
	const trimmed = name.trim();
	if (!trimmed) return "শি";
	return Array.from(trimmed).slice(0, 2).join("");
}
function getMethodDisplayBn(method, mobileProvider) {
	if (method === "cash") return "Cash (নগদ)";
	if (mobileProvider) return `Mobile Banking · ${mobileProvider}`;
	return "Mobile Banking";
}
function getShortMethodBn(method, mobileProvider) {
	if (method === "cash") return "নগদ";
	if (mobileProvider === "bKash") return "bKash";
	if (mobileProvider === "Nagad") return "Nagad";
	if (mobileProvider === "Rocket") return "Rocket";
	if (mobileProvider === "Other") return "মোবাইল ব্যাংকিং";
	return "মোবাইল ব্যাংকিং";
}
function getBatchName(batches, batchId) {
	return batches.find((b) => b.id === batchId)?.name || "নির্ধারিত নয়";
}
function getStudentTuitionDue(student) {
	return Math.max(0, student.monthlyFee - student.paidThisMonth) + Math.max(0, student.previousDue);
}
function getStudentOtherFeeDetails(studentId, otherFeeItems) {
	const details = [];
	for (const item of otherFeeItems) {
		if (!item.studentIds.includes(studentId)) continue;
		const paid = Math.max(0, item.paidByStudent[studentId] || 0);
		const due = Math.max(0, item.amount - paid);
		details.push({
			feeItem: item,
			totalAmount: item.amount,
			paidAmount: paid,
			dueAmount: due
		});
	}
	return details;
}
function getStudentOtherFeeDue(studentId, otherFeeItems) {
	return getStudentOtherFeeDetails(studentId, otherFeeItems).reduce((sum, item) => sum + item.dueAmount, 0);
}
/** Combined due (tuition due + assigned other fee due) */
function getStudentDue(student, otherFeeItems = []) {
	return getStudentTuitionDue(student) + getStudentOtherFeeDue(student.id, otherFeeItems);
}
function getStudentStatus(student, otherFeeItems = []) {
	if (getStudentDue(student, otherFeeItems) === 0) return "paid";
	const otherPaid = getStudentOtherFeeDetails(student.id, otherFeeItems).reduce((s, d) => s + d.paidAmount, 0);
	if (student.paidThisMonth > 0 || otherPaid > 0) return "partial";
	return "due";
}
function getStatusLabelBn(status) {
	if (status === "paid") return "পরিশোধিত";
	if (status === "partial") return "আংশিক";
	return "বকেয়া";
}
function computeStudentLedgerSummary(data, student) {
	const previousTuitionDue = Math.max(0, student.previousDue);
	const currentMonthTuitionPaid = Math.max(0, student.paidThisMonth);
	const currentMonthTuitionDue = Math.max(0, student.monthlyFee - currentMonthTuitionPaid);
	const totalTuitionDue = previousTuitionDue + currentMonthTuitionDue;
	const totalTuitionPaid = data.payments.filter((p) => p.studentId === student.id && p.feeType === "tuition").reduce((sum, p) => sum + p.amount, 0);
	const otherFeeDetails = getStudentOtherFeeDetails(student.id, data.otherFeeItems);
	const otherFeesAssignedTotal = otherFeeDetails.reduce((s, d) => s + d.totalAmount, 0);
	const otherFeesDue = otherFeeDetails.reduce((s, d) => s + d.dueAmount, 0);
	const otherFeesPaid = data.payments.filter((p) => p.studentId === student.id && p.feeType === "other").reduce((sum, p) => sum + p.amount, 0);
	const totalPaidAll = totalTuitionPaid + otherFeesPaid;
	const totalDueAll = totalTuitionDue + otherFeesDue;
	return {
		monthlyFee: student.monthlyFee,
		previousTuitionDue,
		currentMonthTuitionPaid,
		currentMonthTuitionDue,
		totalTuitionDue,
		totalTuitionPaid,
		otherFeesAssignedTotal,
		otherFeesPaid,
		otherFeesDue,
		totalPaidAll,
		totalDueAll,
		otherFeeDetails,
		status: getStudentStatus(student, data.otherFeeItems)
	};
}
function getStudentAttendanceStats(studentId, attendance) {
	let present = 0;
	let absent = 0;
	for (const session of attendance) if (session.presentStudentIds.includes(studentId)) present += 1;
	else if (session.absentStudentIds.includes(studentId)) absent += 1;
	const total = present + absent;
	const pct = total > 0 ? Math.round(present / total * 100) : 100;
	return {
		present,
		absent,
		total,
		pct
	};
}
function computeDashboardSummary(data, referenceDateISO = getTodayISO()) {
	const activeStudents = data.students.filter((s) => s.active);
	const inactiveStudents = data.students.filter((s) => !s.active).length;
	let monthlyExpectedTuition = 0;
	let tuitionDueTotal = 0;
	let otherFeeDueTotal = 0;
	let paidCount = 0;
	let partialCount = 0;
	let dueCount = 0;
	for (const s of activeStudents) {
		monthlyExpectedTuition += s.monthlyFee;
		tuitionDueTotal += getStudentTuitionDue(s);
		otherFeeDueTotal += getStudentOtherFeeDue(s.id, data.otherFeeItems);
		const status = getStudentStatus(s, data.otherFeeItems);
		if (status === "paid") paidCount += 1;
		else if (status === "partial") partialCount += 1;
		else dueCount += 1;
	}
	let tuitionCollected = 0;
	let otherFeeCollected = 0;
	let dailyIncome = 0;
	let monthlyIncome = 0;
	let yearlyIncome = 0;
	const refYear = referenceDateISO.slice(0, 4);
	const refMonth = referenceDateISO.slice(0, 7);
	for (const p of data.payments) {
		if (p.feeType === "tuition") tuitionCollected += p.amount;
		else otherFeeCollected += p.amount;
		if (p.dateISO === referenceDateISO) dailyIncome += p.amount;
		if (p.dateISO.slice(0, 7) === refMonth) monthlyIncome += p.amount;
		if (p.dateISO.slice(0, 4) === refYear) yearlyIncome += p.amount;
	}
	const totalCollected = tuitionCollected + otherFeeCollected;
	const totalExpense = data.expenses.reduce((sum, e) => sum + e.amount, 0);
	const currentMonthTuitionPaid = activeStudents.reduce((sum, s) => sum + Math.min(s.monthlyFee, s.paidThisMonth), 0);
	const collectionRate = monthlyExpectedTuition > 0 ? Math.min(100, Math.round(currentMonthTuitionPaid / monthlyExpectedTuition * 100)) : 0;
	return {
		totalStudents: activeStudents.length,
		inactiveStudents,
		totalClasses: data.classes.length,
		activeBatches: data.batches.length,
		monthlyExpectedTuition,
		tuitionCollected,
		otherFeeCollected,
		totalCollected,
		dailyIncome,
		monthlyIncome,
		yearlyIncome,
		totalExpense,
		netBalance: totalCollected - totalExpense,
		tuitionDueTotal,
		otherFeeDueTotal,
		totalDue: tuitionDueTotal + otherFeeDueTotal,
		collectionRate,
		paidCount,
		partialCount,
		dueCount
	};
}
function computeBatchSummaries(data) {
	return data.batches.map((batch) => {
		const members = data.students.filter((s) => s.active && s.batchId === batch.id);
		const expected = members.reduce((sum, s) => sum + s.monthlyFee, 0);
		const collected = members.reduce((sum, s) => sum + Math.min(s.monthlyFee, s.paidThisMonth), 0);
		const tuitionDue = members.reduce((sum, s) => sum + getStudentTuitionDue(s), 0);
		const otherFeeDue = members.reduce((sum, s) => sum + getStudentOtherFeeDue(s.id, data.otherFeeItems), 0);
		const dueStudents = members.filter((s) => getStudentDue(s, data.otherFeeItems) > 0).length;
		const collectionRate = expected > 0 ? Math.min(100, Math.round(collected / expected * 100)) : 0;
		return {
			batch,
			studentCount: members.length,
			expected,
			collected,
			tuitionDue,
			otherFeeDue,
			totalDue: tuitionDue + otherFeeDue,
			collectionRate,
			dueStudents
		};
	});
}
function computeClassSummaries(data) {
	return data.classes.map((cls) => {
		const classBatches = data.batches.filter((b) => b.classId === cls.id);
		const members = data.students.filter((s) => s.active && s.classId === cls.id);
		const expected = members.reduce((sum, s) => sum + s.monthlyFee, 0);
		const collected = members.reduce((sum, s) => sum + Math.min(s.monthlyFee, s.paidThisMonth), 0);
		const tuitionDue = members.reduce((sum, s) => sum + getStudentTuitionDue(s), 0);
		const otherFeeDue = members.reduce((sum, s) => sum + getStudentOtherFeeDue(s.id, data.otherFeeItems), 0);
		const collectionRate = expected > 0 ? Math.min(100, Math.round(collected / expected * 100)) : 0;
		return {
			coachingClass: cls,
			batchCount: classBatches.length,
			studentCount: members.length,
			expected,
			collected,
			tuitionDue,
			otherFeeDue,
			totalDue: tuitionDue + otherFeeDue,
			collectionRate
		};
	});
}
function filterStudents(students, batches, otherFeeItems, query, statusFilter, batchFilter, activeFilter = "active") {
	const q = query.trim().toLowerCase();
	return students.filter((s) => {
		if (activeFilter === "active" && !s.active) return false;
		if (activeFilter === "inactive" && s.active) return false;
		if (statusFilter !== "all" && getStudentStatus(s, otherFeeItems) !== statusFilter) return false;
		if (batchFilter !== "all" && s.batchId !== batchFilter) return false;
		if (!q) return true;
		const batchName = getBatchName(batches, s.batchId).toLowerCase();
		return s.name.toLowerCase().includes(q) || s.className.toLowerCase().includes(q) || s.phone.toLowerCase().includes(q) || (s.studentPhone || "").toLowerCase().includes(q) || s.guardianName.toLowerCase().includes(q) || batchName.includes(q);
	});
}
function validatePaymentInput(input, student) {
	if (!student) return {
		valid: false,
		parsedAmount: 0,
		error: "অনুগ্রহ করে একজন শিক্ষার্থী নির্বাচন করুন।"
	};
	if (input.feeType === "other" && !input.otherFeeId) return {
		valid: false,
		parsedAmount: 0,
		error: "অনুগ্রহ করে একটি নির্ধারিত অন্যান্য ফি নির্বাচন করুন।"
	};
	if (input.method === "mobile_banking" && !input.mobileProvider) return {
		valid: false,
		parsedAmount: 0,
		error: "মোবাইল ব্যাংকিং মাধ্যম (bKash/Nagad/Rocket/Other) নির্বাচন করুন।"
	};
	const cleaned = input.amount.replace(/[৳,\s]/g, "").trim();
	if (!cleaned) return {
		valid: false,
		parsedAmount: 0,
		error: "টাকার পরিমাণ লিখুন।"
	};
	const parsed = Number(cleaned);
	if (!Number.isFinite(parsed) || parsed <= 0) return {
		valid: false,
		parsedAmount: 0,
		error: "সঠিক ধনাত্মক টাকার পরিমাণ দিন।"
	};
	if (parsed > 5e5) return {
		valid: false,
		parsedAmount: 0,
		error: "সর্বোচ্চ ৳ 500,000 পর্যন্ত এন্ট্রি করা যাবে।"
	};
	return {
		valid: true,
		parsedAmount: Math.round(parsed)
	};
}
/**
* Strictly separates Tuition Fee and Other Fees allocations.
* - Tuition payment ONLY touches student.previousDue -> student.paidThisMonth
* - Other Fee payment ONLY touches otherFeeItem.paidByStudent[studentId]
*/
function recordPayment(data, input) {
	const student = data.students.find((s) => s.id === input.studentId);
	const validation = validatePaymentInput(input, student);
	if (!validation.valid || !student) throw new Error(validation.error || "অবৈধ পেমেন্ট তথ্য");
	const amount = validation.parsedAmount;
	let appliedToPreviousDue = 0;
	let appliedToCurrentMonth = 0;
	let categoryLabel = "মাসিক বেতন";
	let nextStudents = data.students;
	let nextOtherFeeItems = data.otherFeeItems;
	if (input.feeType === "tuition") {
		let remaining = amount;
		let nextPrevDue = student.previousDue;
		let nextPaidThisMonth = student.paidThisMonth;
		if (nextPrevDue > 0) {
			appliedToPreviousDue = Math.min(nextPrevDue, remaining);
			nextPrevDue -= appliedToPreviousDue;
			remaining -= appliedToPreviousDue;
		}
		appliedToCurrentMonth = remaining;
		nextPaidThisMonth += remaining;
		nextStudents = data.students.map((s) => s.id === student.id ? {
			...s,
			previousDue: nextPrevDue,
			paidThisMonth: nextPaidThisMonth
		} : s);
	} else {
		const feeItem = data.otherFeeItems.find((f) => f.id === input.otherFeeId);
		if (!feeItem) throw new Error("নির্বাচিত অন্যান্য ফি খুঁজে পাওয়া যায়নি।");
		categoryLabel = feeItem.title;
		nextOtherFeeItems = data.otherFeeItems.map((f) => {
			if (f.id !== feeItem.id) return f;
			const alreadyPaid = f.paidByStudent[student.id] || 0;
			const ensuredStudents = f.studentIds.includes(student.id) ? f.studentIds : [...f.studentIds, student.id];
			return {
				...f,
				studentIds: ensuredStudents,
				paidByStudent: {
					...f.paidByStudent,
					[student.id]: alreadyPaid + amount
				}
			};
		});
	}
	const seq = String(data.payments.length + 1).padStart(2, "0");
	const yymm = input.dateISO.slice(2, 7).replace("-", "") || "2612";
	const receipt = {
		id: `pay-${Date.now()}-${seq}`,
		studentId: student.id,
		studentNameSnapshot: student.name,
		amount,
		dateISO: input.dateISO,
		dateLabel: formatDateBn(input.dateISO),
		monthLabel: input.monthLabel,
		feeType: input.feeType,
		categoryLabel,
		otherFeeId: input.feeType === "other" ? input.otherFeeId : void 0,
		method: input.method,
		mobileProvider: input.method === "mobile_banking" ? input.mobileProvider : void 0,
		transactionId: input.method === "mobile_banking" ? input.transactionId?.trim() || void 0 : void 0,
		receiptNo: `REC-${yymm}-${seq}`,
		note: input.note?.trim() || void 0,
		appliedToPreviousDue,
		appliedToCurrentMonth
	};
	return {
		nextData: {
			...data,
			students: nextStudents,
			otherFeeItems: nextOtherFeeItems,
			payments: [receipt, ...data.payments]
		},
		receipt
	};
}
function reversePayment(data, paymentId) {
	const target = data.payments.find((p) => p.id === paymentId);
	if (!target) return data;
	let nextStudents = data.students;
	let nextOtherFeeItems = data.otherFeeItems;
	if (target.feeType === "tuition") nextStudents = data.students.map((s) => {
		if (s.id !== target.studentId) return s;
		return {
			...s,
			previousDue: Math.max(0, s.previousDue + target.appliedToPreviousDue),
			paidThisMonth: Math.max(0, s.paidThisMonth - target.appliedToCurrentMonth)
		};
	});
	else if (target.otherFeeId) nextOtherFeeItems = data.otherFeeItems.map((f) => {
		if (f.id !== target.otherFeeId) return f;
		const prevPaid = f.paidByStudent[target.studentId] || 0;
		const updatedPaid = Math.max(0, prevPaid - target.amount);
		return {
			...f,
			paidByStudent: {
				...f.paidByStudent,
				[target.studentId]: updatedPaid
			}
		};
	});
	return {
		...data,
		students: nextStudents,
		otherFeeItems: nextOtherFeeItems,
		payments: data.payments.filter((p) => p.id !== paymentId)
	};
}
function addStudent(data, payload) {
	const joined = payload.joinedDate?.trim() || getTodayISO();
	const fee = Math.max(0, Math.round(payload.monthlyFee));
	const newStudent = {
		id: `st-${Date.now()}`,
		name: payload.name.trim(),
		initials: getInitials(payload.name),
		classId: payload.classId,
		className: payload.className.trim(),
		batchId: payload.batchId,
		monthlyFee: fee,
		paidThisMonth: 0,
		previousDue: Math.max(0, Math.round(payload.previousDue)),
		studentPhone: payload.studentPhone?.trim() || void 0,
		guardianName: payload.guardianName.trim(),
		guardianRelation: payload.guardianRelation.trim() || "বাবা",
		phone: payload.phone.trim(),
		address: payload.address?.trim() || void 0,
		joinedDate: joined,
		avatarTone: AVATAR_TONES[data.students.length % AVATAR_TONES.length],
		active: true,
		feeHistory: [{
			id: `fh-${Date.now()}`,
			dateISO: joined,
			oldFee: 0,
			newFee: fee,
			reason: "ভর্তির সময় নির্ধারিত"
		}]
	};
	return {
		...data,
		students: [newStudent, ...data.students]
	};
}
function updateStudent(data, studentId, updates, feeChangeReason) {
	return {
		...data,
		students: data.students.map((s) => {
			if (s.id !== studentId) return s;
			const nextFee = updates.monthlyFee !== void 0 ? Math.max(0, Math.round(updates.monthlyFee)) : s.monthlyFee;
			const nextHistory = nextFee !== s.monthlyFee ? [{
				id: `fh-${Date.now()}`,
				dateISO: getTodayISO(),
				oldFee: s.monthlyFee,
				newFee: nextFee,
				reason: feeChangeReason || "প্রোফাইল থেকে বেতন পরিবর্তন"
			}, ...s.feeHistory || []] : s.feeHistory || [];
			return {
				...s,
				...updates,
				monthlyFee: nextFee,
				initials: updates.name ? getInitials(updates.name) : s.initials,
				feeHistory: nextHistory
			};
		})
	};
}
function toggleStudentActive(data, studentId) {
	return {
		...data,
		students: data.students.map((s) => s.id === studentId ? {
			...s,
			active: !s.active
		} : s)
	};
}
function transferStudentBatch(data, studentId, targetBatchId, updateFeeToBatchDefault) {
	const targetBatch = data.batches.find((b) => b.id === targetBatchId);
	if (!targetBatch) return data;
	return {
		...data,
		students: data.students.map((s) => {
			if (s.id !== studentId) return s;
			const nextFee = updateFeeToBatchDefault ? targetBatch.monthlyFee : s.monthlyFee;
			const nextHistory = nextFee !== s.monthlyFee ? [{
				id: `fh-${Date.now()}`,
				dateISO: getTodayISO(),
				oldFee: s.monthlyFee,
				newFee: nextFee,
				reason: `ব্যাচ পরিবর্তন (${targetBatch.name})`
			}, ...s.feeHistory || []] : s.feeHistory || [];
			return {
				...s,
				batchId: targetBatch.id,
				classId: targetBatch.classId,
				className: targetBatch.className,
				monthlyFee: nextFee,
				feeHistory: nextHistory
			};
		})
	};
}
function deleteStudent(data, studentId) {
	return {
		...data,
		students: data.students.filter((s) => s.id !== studentId)
	};
}
function createOtherFeeItem(data, payload) {
	const activeStudents = data.students.filter((s) => s.active);
	let studentIds = [];
	if (payload.assignedScope === "student") studentIds = [payload.targetId];
	else if (payload.assignedScope === "batch") studentIds = activeStudents.filter((s) => s.batchId === payload.targetId).map((s) => s.id);
	else studentIds = activeStudents.filter((s) => s.classId === payload.targetId).map((s) => s.id);
	const nextItem = {
		id: `fee-${Date.now()}`,
		title: payload.title.trim(),
		category: payload.category,
		amount: Math.max(0, Math.round(payload.amount)),
		assignedScope: payload.assignedScope,
		targetId: payload.targetId,
		studentIds,
		dueDateISO: payload.dueDateISO || void 0,
		createdAtISO: getTodayISO(),
		note: payload.note?.trim() || void 0,
		paidByStudent: {}
	};
	return {
		...data,
		otherFeeItems: [nextItem, ...data.otherFeeItems]
	};
}
function deleteOtherFeeItem(data, feeId) {
	return {
		...data,
		otherFeeItems: data.otherFeeItems.filter((f) => f.id !== feeId)
	};
}
function saveExpense(data, payload) {
	return {
		...data,
		expenses: [{
			id: `exp-${Date.now()}`,
			title: payload.title.trim(),
			category: payload.category,
			amount: Math.max(0, Math.round(payload.amount)),
			method: payload.method,
			mobileProvider: payload.method === "mobile_banking" ? payload.mobileProvider : void 0,
			dateISO: payload.dateISO,
			dateLabel: formatDateBn(payload.dateISO),
			note: payload.note?.trim() || void 0
		}, ...data.expenses]
	};
}
function deleteExpense(data, expenseId) {
	return {
		...data,
		expenses: data.expenses.filter((e) => e.id !== expenseId)
	};
}
function saveBatchAttendance(data, batchId, dateISO, presentStudentIds, absentStudentIds) {
	const existingIdx = data.attendance.findIndex((a) => a.batchId === batchId && a.dateISO === dateISO);
	const record = {
		id: existingIdx >= 0 ? data.attendance[existingIdx].id : `att-${Date.now()}`,
		batchId,
		dateISO,
		presentStudentIds: Array.from(new Set(presentStudentIds)),
		absentStudentIds: Array.from(new Set(absentStudentIds))
	};
	if (existingIdx >= 0) {
		const next = [...data.attendance];
		next[existingIdx] = record;
		return {
			...data,
			attendance: next
		};
	}
	return {
		...data,
		attendance: [record, ...data.attendance]
	};
}
function buildGuardianReminderMessage(data, student) {
	const ledger = computeStudentLedgerSummary(data, student);
	const batchName = getBatchName(data.batches, student.batchId);
	return (data.settings.smsTemplate?.trim() || "আসসালামু আলাইকুম {guardianName}। {centerName} থেকে জানানো যাচ্ছে যে, {studentName} ({className}, {batchName})-এর {month} পর্যন্ত পূর্বের বকেয়া {previousDue}, চলতি মাসের বেতন বাকি {currentTuitionDue}, অন্যান্য ফি বাকি {otherFeeDue} এবং মোট পরিশোধযোগ্য {totalDue}। অনুগ্রহ করে সুবিধাজনক সময়ে পরিশোধ করবেন। যোগাযোগ: {phone}").replaceAll("{guardianName}", student.guardianName).replaceAll("{studentName}", student.name).replaceAll("{className}", student.className).replaceAll("{batchName}", batchName).replaceAll("{centerName}", data.settings.centerName).replaceAll("{month}", data.settings.activeMonthLabel).replaceAll("{previousDue}", formatCurrency(ledger.previousTuitionDue)).replaceAll("{currentTuitionDue}", formatCurrency(ledger.currentMonthTuitionDue)).replaceAll("{otherFeeDue}", formatCurrency(ledger.otherFeesDue)).replaceAll("{totalDue}", formatCurrency(ledger.totalDueAll)).replaceAll("{phone}", data.settings.phone);
}
function buildNotifications(data) {
	const items = [];
	const activeStudents = data.students.filter((s) => s.active);
	for (const s of activeStudents) {
		const batchName = getBatchName(data.batches, s.batchId);
		const currentDue = Math.max(0, s.monthlyFee - s.paidThisMonth);
		if (s.previousDue > 0) items.push({
			id: `n-overdue-${s.id}`,
			kind: "overdue",
			studentId: s.id,
			studentName: s.name,
			className: s.className,
			batchName,
			guardianName: s.guardianName,
			phone: s.phone,
			title: "মেয়াদোত্তীর্ণ পূর্বের বকেয়া বেতন",
			subtitle: `${s.className} · ${batchName}`,
			amount: s.previousDue
		});
		if (currentDue > 0) items.push({
			id: `n-tuition-${s.id}`,
			kind: "tuition_due",
			studentId: s.id,
			studentName: s.name,
			className: s.className,
			batchName,
			guardianName: s.guardianName,
			phone: s.phone,
			title: `${data.settings.activeMonthLabel} মাসের বেতন বাকি`,
			subtitle: `${s.className} · ${batchName}`,
			amount: currentDue
		});
		for (const fee of data.otherFeeItems) {
			if (!fee.studentIds.includes(s.id)) continue;
			const paid = fee.paidByStudent[s.id] || 0;
			const due = Math.max(0, fee.amount - paid);
			if (due <= 0) continue;
			let kind = "other_fee";
			if (fee.category === "পরীক্ষার ফি" || fee.category === "মাসিক টেস্ট ফি" || fee.category === "অর্ধ-বার্ষিক পরীক্ষা ফি" || fee.category === "বার্ষিক পরীক্ষা ফি") kind = "exam_fee";
			else if (fee.category === "শিট ফি" || fee.category === "স্টাডি ম্যাটেরিয়াল ফি") kind = "sheet_fee";
			items.push({
				id: `n-other-${fee.id}-${s.id}`,
				kind,
				studentId: s.id,
				studentName: s.name,
				className: s.className,
				batchName,
				guardianName: s.guardianName,
				phone: s.phone,
				title: fee.title,
				subtitle: `${fee.category} · ${batchName}`,
				amount: due,
				dueDateISO: fee.dueDateISO,
				otherFeeId: fee.id
			});
		}
	}
	return items;
}
function escapeCSVCell(v) {
	return `"${String(v).replace(/"/g, "\"\"")}"`;
}
function exportStudentsCSV(data) {
	return "﻿" + [[
		"শিক্ষার্থীর নাম",
		"ক্লাস",
		"ব্যাচ",
		"ভর্তির তারিখ",
		"শিক্ষার্থীর মোবাইল",
		"অভিভাবক",
		"অভিভাবকের মোবাইল",
		"অবস্থা",
		"মাসিক ফি",
		"বেতন বকেয়া",
		"অন্যান্য ফি বকেয়া",
		"মোট বকেয়া"
	], ...data.students.map((s) => {
		const ledger = computeStudentLedgerSummary(data, s);
		return [
			s.name,
			s.className,
			getBatchName(data.batches, s.batchId),
			s.joinedDate,
			s.studentPhone || "",
			`${s.guardianName} (${s.guardianRelation})`,
			s.phone,
			s.active ? "সক্রিয়" : "নিষ্ক্রিয়",
			s.monthlyFee,
			ledger.totalTuitionDue,
			ledger.otherFeesDue,
			ledger.totalDueAll
		];
	})].map((r) => r.map(escapeCSVCell).join(",")).join("\n");
}
function exportLedgerCSV(data) {
	return "﻿" + [[
		"রশিদ নং",
		"তারিখ",
		"শিক্ষার্থীর নাম",
		"লেজার ধরন",
		"খাত / ফি বিবরণ",
		"মাস",
		"পরিমাণ (৳)",
		"মাধ্যম",
		"প্রোভাইডার",
		"Transaction ID",
		"নোট / রেফারেন্স"
	], ...data.payments.map((p) => [
		p.receiptNo,
		p.dateISO,
		p.studentNameSnapshot,
		p.feeType === "tuition" ? "মাসিক বেতন" : "অন্যান্য ফি",
		p.categoryLabel,
		p.monthLabel,
		p.amount,
		p.method === "cash" ? "Cash" : "Mobile Banking",
		p.mobileProvider || "",
		p.transactionId || "",
		p.note || ""
	])].map((r) => r.map(escapeCSVCell).join(",")).join("\n");
}
function serializeBackup(data) {
	const payload = {
		...data,
		version: 2,
		settings: {
			...data.settings,
			lastBackupAt: (/* @__PURE__ */ new Date()).toISOString()
		}
	};
	return JSON.stringify(payload, null, 2);
}
/**
* Validates and migrates both v1 and v2 backup/localStorage payloads cleanly.
*/
function parseAndValidateBackup(raw) {
	try {
		const parsed = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object") return {
			valid: false,
			error: "ফাইলটি সঠিক JSON ব্যাকআপ নয়।"
		};
		if (!parsed.settings || !Array.isArray(parsed.batches) || !Array.isArray(parsed.students) || !Array.isArray(parsed.payments) || !Array.isArray(parsed.expenses)) return {
			valid: false,
			error: "ব্যাকআপ ফাইলের কাঠামো অসম্পূর্ণ। অনুগ্রহ করে এই অ্যাপ থেকে নেওয়া JSON ফাইল নির্বাচন করুন।"
		};
		const rawSettings = parsed.settings;
		const settings = {
			centerName: String(rawSettings.centerName || "কোচিং সেন্টার"),
			directorName: String(rawSettings.directorName || ""),
			phone: String(rawSettings.phone || ""),
			address: String(rawSettings.address || ""),
			activeMonthLabel: String(rawSettings.activeMonthLabel || "ডিসেম্বর ২০২৬"),
			receiptNote: String(rawSettings.receiptNote || ""),
			smsTemplate: typeof rawSettings.smsTemplate === "string" && rawSettings.smsTemplate.trim() ? rawSettings.smsTemplate : DEFAULT_SMS_TEMPLATE,
			logoDataUrl: typeof rawSettings.logoDataUrl === "string" ? rawSettings.logoDataUrl : void 0,
			lastBackupAt: typeof rawSettings.lastBackupAt === "string" ? rawSettings.lastBackupAt : void 0
		};
		const classMap = /* @__PURE__ */ new Map();
		if (Array.isArray(parsed.classes)) {
			for (const c of parsed.classes) if (c && c.id && c.name) classMap.set(c.name, c);
		}
		const batches = parsed.batches.map((b, idx) => {
			const cName = String(b.className || "সাধারণ শ্রেণি");
			let classObj = classMap.get(cName);
			if (!classObj) {
				const existingById = Array.from(classMap.values()).find((x) => x.id === b.classId);
				if (existingById) classObj = existingById;
				else {
					classObj = {
						id: typeof b.classId === "string" ? b.classId : `cls-m-${idx + 1}`,
						name: cName
					};
					classMap.set(cName, classObj);
				}
			}
			return {
				id: String(b.id),
				classId: classObj.id,
				className: classObj.name,
				name: String(b.name || "ব্যাচ"),
				subject: String(b.subject || "সাধারণ"),
				schedule: String(b.schedule || ""),
				time: String(b.time || ""),
				room: String(b.room || ""),
				monthlyFee: Number(b.monthlyFee) || 0
			};
		});
		const classes = Array.from(classMap.values());
		const findBatchClass = (batchId, fallbackClassName) => {
			const bt = batches.find((x) => x.id === batchId);
			if (bt) return {
				classId: bt.classId,
				className: bt.className
			};
			const existing = classes.find((c) => c.name === fallbackClassName);
			return {
				classId: existing?.id || classes[0]?.id || "cls-default",
				className: existing?.name || fallbackClassName || "সাধারণ শ্রেণি"
			};
		};
		const students = parsed.students.map((s) => {
			const bId = String(s.batchId || batches[0]?.id || "");
			const cls = findBatchClass(bId, String(s.className || ""));
			return {
				id: String(s.id),
				name: String(s.name || ""),
				initials: String(s.initials || getInitials(String(s.name || ""))),
				classId: typeof s.classId === "string" ? s.classId : cls.classId,
				className: String(s.className || cls.className),
				batchId: bId,
				monthlyFee: Number(s.monthlyFee) || 0,
				paidThisMonth: Number(s.paidThisMonth) || 0,
				previousDue: Number(s.previousDue) || 0,
				studentPhone: typeof s.studentPhone === "string" ? s.studentPhone : void 0,
				guardianName: String(s.guardianName || ""),
				guardianRelation: String(s.guardianRelation || "বাবা"),
				phone: String(s.phone || ""),
				address: typeof s.address === "string" ? s.address : void 0,
				joinedDate: String(s.joinedDate || getTodayISO()),
				avatarTone: String(s.avatarTone || AVATAR_TONES[0]),
				active: typeof s.active === "boolean" ? s.active : true,
				feeHistory: Array.isArray(s.feeHistory) ? s.feeHistory : []
			};
		});
		const migrateMethod = (rawMethod, rawProvider) => {
			if (rawMethod === "cash") return { method: "cash" };
			if (rawMethod === "mobile_banking") {
				const p = String(rawProvider || "Other");
				return {
					method: "mobile_banking",
					mobileProvider: [
						"bKash",
						"Nagad",
						"Rocket",
						"Other"
					].includes(p) ? p : "Other"
				};
			}
			if (rawMethod === "bkash") return {
				method: "mobile_banking",
				mobileProvider: "bKash"
			};
			if (rawMethod === "nagad") return {
				method: "mobile_banking",
				mobileProvider: "Nagad"
			};
			return {
				method: "mobile_banking",
				mobileProvider: "Other"
			};
		};
		const payments = parsed.payments.map((p) => {
			const mm = migrateMethod(p.method, p.mobileProvider);
			const catStr = String(p.categoryLabel || p.category || "মাসিক বেতন");
			const isTuition = p.feeType === "tuition" || !p.feeType && catStr === "মাসিক বেতন";
			return {
				id: String(p.id),
				studentId: String(p.studentId || ""),
				studentNameSnapshot: String(p.studentNameSnapshot || ""),
				amount: Number(p.amount) || 0,
				dateISO: String(p.dateISO || getTodayISO()),
				dateLabel: String(p.dateLabel || formatDateBn(String(p.dateISO || getTodayISO()))),
				monthLabel: String(p.monthLabel || settings.activeMonthLabel),
				feeType: isTuition ? "tuition" : "other",
				categoryLabel: catStr,
				otherFeeId: typeof p.otherFeeId === "string" ? p.otherFeeId : void 0,
				method: mm.method,
				mobileProvider: mm.mobileProvider,
				transactionId: typeof p.transactionId === "string" ? p.transactionId : void 0,
				receiptNo: String(p.receiptNo || ""),
				note: typeof p.note === "string" ? p.note : void 0,
				appliedToPreviousDue: Number(p.appliedToPreviousDue) || 0,
				appliedToCurrentMonth: Number(p.appliedToCurrentMonth) || 0
			};
		});
		const expenses = parsed.expenses.map((e) => {
			const mm = migrateMethod(e.method, e.mobileProvider);
			return {
				id: String(e.id),
				title: String(e.title || ""),
				category: String(e.category || "আপ্যায়ন ও অন্যান্য"),
				amount: Number(e.amount) || 0,
				dateISO: String(e.dateISO || getTodayISO()),
				dateLabel: String(e.dateLabel || formatDateBn(String(e.dateISO || getTodayISO()))),
				method: mm.method,
				mobileProvider: mm.mobileProvider,
				note: typeof e.note === "string" ? e.note : void 0
			};
		});
		return {
			valid: true,
			data: {
				version: 2,
				settings,
				classes,
				batches,
				students,
				otherFeeItems: Array.isArray(parsed.otherFeeItems) ? parsed.otherFeeItems : [],
				payments,
				expenses,
				attendance: Array.isArray(parsed.attendance) ? parsed.attendance : []
			}
		};
	} catch {
		return {
			valid: false,
			error: "ফাইলটি পড়া যায়নি। অনুগ্রহ করে সঠিক ব্যাকআপ ফাইল দিন।"
		};
	}
}
function resetMonthlyBillingCycle(data, nextMonthLabel) {
	const nextStudents = data.students.map((s) => {
		if (!s.active) return s;
		const unpaidCurrent = Math.max(0, s.monthlyFee - s.paidThisMonth);
		return {
			...s,
			previousDue: s.previousDue + unpaidCurrent,
			paidThisMonth: 0
		};
	});
	return {
		...data,
		settings: {
			...data.settings,
			activeMonthLabel: nextMonthLabel
		},
		students: nextStudents
	};
}
// node_modules/react/cjs/react-jsx-runtime.production.js
/**
* @license React
* react-jsx-runtime.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_jsx_runtime_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	function jsxProd(type, config, maybeKey) {
		var key = null;
		void 0 !== maybeKey && (key = "" + maybeKey);
		void 0 !== config.key && (key = "" + config.key);
		if ("key" in config) {
			maybeKey = {};
			for (var propName in config) "key" !== propName && (maybeKey[propName] = config[propName]);
		} else maybeKey = config;
		config = maybeKey.ref;
		return {
			$$typeof: REACT_ELEMENT_TYPE,
			type,
			key,
			ref: void 0 !== config ? config : null,
			props: maybeKey
		};
	}
	exports.Fragment = Symbol.for("react.fragment");
	exports.jsx = jsxProd;
	exports.jsxs = jsxProd;
}));
// src/components/common/NotificationCenterModal.tsx
var import_jsx_runtime = (/* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_jsx_runtime_production();
})))();
var FILTER_TABS = [
	{
		id: "all",
		label: "সব"
	},
	{
		id: "overdue",
		label: "মেয়াদোত্তীর্ণ"
	},
	{
		id: "tuition_due",
		label: "বেতন বাকি"
	},
	{
		id: "exam_fee",
		label: "পরীক্ষার ফি"
	},
	{
		id: "sheet_fee",
		label: "শিট ফি"
	},
	{
		id: "other_fee",
		label: "অন্যান্য ফি"
	}
];
var KIND_STYLE = {
	overdue: {
		bg: "bg-[#FEECEC]",
		text: "text-[#B91C1C]",
		label: "মেয়াদোত্তীর্ণ"
	},
	tuition_due: {
		bg: "bg-[#FEF3E2]",
		text: "text-[#B45309]",
		label: "বেতন বাকি"
	},
	exam_fee: {
		bg: "bg-[#E3F2EC]",
		text: "text-[#0B533E]",
		label: "পরীক্ষার ফি"
	},
	sheet_fee: {
		bg: "bg-[#EAF2EE]",
		text: "text-[#445C53]",
		label: "শিট ফি"
	},
	other_fee: {
		bg: "bg-[#EAF2EE]",
		text: "text-[#445C53]",
		label: "অন্যান্য ফি"
	}
};
function NotificationCenterModal({ data, onOpenSMSComposer, onPayNow, onSelectStudent, onClose }) {
	const [filter, setFilter] = import_react.useState("all");
	const allNotifications = import_react.useMemo(() => buildNotifications(data), [data]);
	const filtered = import_react.useMemo(() => filter === "all" ? allNotifications : allNotifications.filter((n) => n.kind === filter), [allNotifications, filter]);
	const countByKind = import_react.useMemo(() => {
		const counts = { all: allNotifications.length };
		for (const n of allNotifications) counts[n.kind] = (counts[n.kind] || 0) + 1;
		return counts;
	}, [allNotifications]);
	const totalFilteredDue = import_react.useMemo(() => filtered.reduce((sum, n) => sum + n.amount, 0), [filtered]);
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs no-print",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "notification-center-title",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "w-full sm:max-w-xl max-h-[90dvh] flex flex-col bg-[#F4F7F5] rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "bg-white px-5 py-4 border-b border-[#DCE6E1] flex items-center justify-between gap-3 shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-2.5 min-w-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "w-9 h-9 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(Bell, { className: "w-4.5 h-4.5" })
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
								id: "notification-center-title",
								className: "text-base font-bold text-[#11221B] truncate",
								children: "নোটিফিকেশন ও রিমাইন্ডার"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
								className: "text-xs text-[#687E76] font-mono tabular-nums",
								children: [
									filtered.length,
									"টি নোটিফিকেশন · মোট ",
									formatCurrency(totalFilteredDue)
								]
							})]
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						"aria-label": "বন্ধ করুন",
						className: "w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "bg-white px-4 py-2.5 border-b border-[#EAF2EE] flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0",
					children: FILTER_TABS.map((tab) => {
						const active = filter === tab.id;
						const count = countByKind[tab.id] || 0;
						return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => setFilter(tab.id),
							className: `px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${active ? "bg-[#0F6B50] text-white" : "bg-[#EAF2EE] text-[#445C53] hover:bg-[#DCE6E1]"}`,
							children: [
								tab.label,
								" (",
								count,
								")"
							]
						}, tab.id);
					})
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "flex-1 overflow-y-auto p-4 space-y-2.5",
					children: filtered.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bg-white rounded-2xl border border-[#DCE6E1] p-8 text-center",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-sm font-semibold text-[#11221B]",
							children: "এই বিভাগে কোনো বকেয়া নোটিফিকেশন নেই"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#687E76] mt-1",
							children: "সব শিক্ষার্থীর সংশ্লিষ্ট ফি পরিশোধ করা আছে।"
						})]
					}) : filtered.map((item) => {
						const badge = KIND_STYLE[item.kind];
						const studentObj = data.students.find((s) => s.id === item.studentId);
						const feeType = item.kind === "overdue" || item.kind === "tuition_due" ? "tuition" : "other";
						return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bg-white rounded-2xl border border-[#DCE6E1] p-3.5 space-y-2.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-start justify-between gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "min-w-0",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center gap-2 flex-wrap",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: `px-2 py-0.5 rounded-md text-[11px] font-semibold ${badge.bg} ${badge.text}`,
												children: badge.label
											}), item.dueDateISO && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
												className: "text-[11px] text-[#687E76] font-mono",
												children: ["শেষ তারিখ: ", formatDateBn(item.dueDateISO)]
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => {
												onSelectStudent(item.studentId);
												onClose();
											},
											className: "text-sm font-bold text-[#11221B] hover:text-[#0F6B50] mt-1.5 text-left block truncate cursor-pointer",
											children: item.studentName
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
											className: "text-xs text-[#687E76] truncate",
											children: [
												item.title,
												" · ",
												item.subtitle
											]
										})
									]
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-sm font-bold font-mono tabular-nums text-[#B91C1C] shrink-0",
									children: formatCurrency(item.amount)
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "grid grid-cols-3 gap-2 pt-1 border-t border-[#EAF2EE]",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("a", {
										href: `tel:${item.phone}`,
										className: "min-h-[38px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-xs font-semibold flex items-center justify-center gap-1 hover:bg-[#DCE6E1] transition-colors",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Phone, { className: "w-3.5 h-3.5 shrink-0" }), "কল"]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										disabled: !studentObj,
										onClick: () => {
											if (studentObj) onOpenSMSComposer(studentObj);
										},
										className: "min-h-[38px] rounded-xl bg-white border border-[#DCE6E1] text-[#445C53] text-xs font-semibold flex items-center justify-center gap-1 hover:bg-[#F4F7F5] transition-colors cursor-pointer disabled:opacity-50",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(MessageSquare, { className: "w-3.5 h-3.5 shrink-0" }), "SMS লিখুন"]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => {
											onPayNow(item.studentId, feeType, item.otherFeeId);
											onClose();
										},
										className: "min-h-[38px] rounded-xl bg-[#0F6B50] text-white text-xs font-bold flex items-center justify-center gap-1 hover:bg-[#0B533E] transition-colors cursor-pointer",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(CreditCard, { className: "w-3.5 h-3.5 shrink-0" }), "পেমেন্ট"]
									})
								]
							})]
						}, item.id);
					})
				})
			]
		})
	});
}
// src/components/common/ReceiptModal.tsx
function ReceiptModal({ receipt, student, ledger, settings, batchName, onClose }) {
	const [copied, setCopied] = import_react.useState(false);
	const methodDisplay = getMethodDisplayBn(receipt.method, receipt.mobileProvider);
	const shareText = [
		settings.centerName,
		`পেমেন্ট রশিদ: ${receipt.receiptNo}`,
		`শিক্ষার্থী: ${receipt.studentNameSnapshot}`,
		`ক্লাস/ব্যাচ: ${student ? `${student.className} · ` : ""}${batchName}`,
		`খাত: ${receipt.feeType === "tuition" ? "মাসিক বেতন" : "অন্যান্য ফি"} — ${receipt.categoryLabel} (${receipt.monthLabel})`,
		`পরিশোধ: ${formatCurrency(receipt.amount)} (${methodDisplay})`,
		receipt.transactionId ? `Transaction ID: ${receipt.transactionId}` : "",
		receipt.note ? `রেফারেন্স/নোট: ${receipt.note}` : "",
		`তারিখ: ${receipt.dateLabel}`,
		ledger ? `বেতন বকেয়া: ${formatCurrency(ledger.totalTuitionDue)} | অন্যান্য ফি বকেয়া: ${formatCurrency(ledger.otherFeesDue)}` : "",
		settings.receiptNote
	].filter(Boolean).join("\n");
	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(shareText);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 2200);
		} catch {
			setCopied(false);
		}
	};
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#11221B]/45 backdrop-blur-xs",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "receipt-modal-title",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "w-full max-w-md bg-white rounded-2xl border border-[#DCE6E1] shadow-xl overflow-hidden print-surface",
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "bg-[#0F6B50] px-5 py-4 text-white flex items-start justify-between gap-3",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-2.5 min-w-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("img", {
						src: settings.logoDataUrl || "/hishabi-logo.png",
						alt: settings.centerName || "হিসাবি (Hishabi)",
						className: "w-10 h-10 rounded-xl object-contain bg-white shrink-0"
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
							id: "receipt-modal-title",
							className: "text-base font-bold truncate",
							children: settings.centerName || "হিসাবি (Hishabi)"
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
							className: "text-xs opacity-85 truncate",
							children: ["হিসাবি (Hishabi) · পেমেন্ট রশিদ", settings.phone ? ` · ${settings.phone}` : ""]
						})]
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onClose,
					"aria-label": "বন্ধ করুন",
					className: "w-8 h-8 rounded-lg flex items-center justify-center bg-white/15 hover:bg-white/25 cursor-pointer no-print shrink-0",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
				})]
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "p-5 space-y-4",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "text-center pb-3 border-b border-dashed border-[#DCE6E1]",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#687E76] font-mono",
								children: receipt.receiptNo
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-3xl font-bold text-[#0F6B50] font-mono tabular-nums mt-1",
								children: formatCurrency(receipt.amount)
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs font-semibold text-[#445C53] mt-0.5",
								children: receipt.feeType === "tuition" ? "মাসিক বেতন" : `অন্যান্য ফি · ${receipt.categoryLabel}`
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "space-y-2 text-sm",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex justify-between gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[#687E76]",
									children: "শিক্ষার্থী"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-semibold text-[#11221B] text-right",
									children: receipt.studentNameSnapshot
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex justify-between gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[#687E76]",
									children: "ক্লাস / ব্যাচ"
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "font-medium text-[#11221B] text-right",
									children: [student ? `${student.className} · ` : "", batchName]
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex justify-between gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[#687E76]",
									children: "মাস / সময়কাল"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-medium text-[#11221B] text-right",
									children: receipt.monthLabel
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex justify-between gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[#687E76]",
									children: "পেমেন্ট মাধ্যম"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-medium text-[#11221B] text-right",
									children: methodDisplay
								})]
							}),
							receipt.transactionId && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex justify-between gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[#687E76]",
									children: "Transaction ID"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-semibold font-mono text-[#11221B] text-right",
									children: receipt.transactionId
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex justify-between gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[#687E76]",
									children: "তারিখ"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-medium text-[#11221B] font-mono text-right",
									children: receipt.dateLabel
								})]
							}),
							receipt.note && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex justify-between gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[#687E76]",
									children: "রেফারেন্স / নোট"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-medium text-[#11221B] text-right",
									children: receipt.note
								})]
							}),
							ledger && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "pt-2 border-t border-[#EAF2EE] space-y-1",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex justify-between gap-3 text-xs",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-[#687E76]",
											children: "বেতন বকেয়া"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: `font-bold font-mono tabular-nums ${ledger.totalTuitionDue > 0 ? "text-[#B91C1C]" : "text-[#0F6B50]"}`,
											children: formatCurrency(ledger.totalTuitionDue)
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex justify-between gap-3 text-xs",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-[#687E76]",
											children: "অন্যান্য ফি বকেয়া"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: `font-bold font-mono tabular-nums ${ledger.otherFeesDue > 0 ? "text-[#B45309]" : "text-[#0F6B50]"}`,
											children: formatCurrency(ledger.otherFeesDue)
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex justify-between gap-3 pt-1",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-[#445C53] font-semibold",
											children: "মোট বকেয়া"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: `font-bold font-mono tabular-nums ${ledger.totalDueAll > 0 ? "text-[#B91C1C]" : "text-[#0F6B50]"}`,
											children: formatCurrency(ledger.totalDueAll)
										})]
									})
								]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-xs text-center text-[#687E76] bg-[#F4F7F5] rounded-xl px-3 py-2",
						children: settings.receiptNote
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-2 gap-2.5 no-print",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: handleCopy,
							className: "min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl text-sm font-semibold bg-[#E3F2EC] text-[#0B533E] hover:bg-[#D4EAE1] transition-colors cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Copy, { className: "w-4 h-4" }), copied ? "কপি হয়েছে" : "কপি করুন"]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => window.print(),
							className: "min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl text-sm font-bold bg-[#0F6B50] text-white hover:bg-[#0B533E] transition-colors cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Printer, { className: "w-4 h-4" }), "প্রিন্ট / PDF"]
						})]
					})
				]
			})]
		})
	});
}
// src/components/common/SMSComposerModal.tsx
function SMSComposerModal({ data, student, onToast, onClose }) {
	const ledger = computeStudentLedgerSummary(data, student);
	const [message, setMessage] = import_react.useState(() => buildGuardianReminderMessage(data, student));
	const smsHref = `sms:${student.phone}?body=${encodeURIComponent(message)}`;
	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(message);
			onToast("SMS বার্তা কপি হয়েছে");
		} catch {
			onToast("কপি করা যায়নি");
		}
	};
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "sms-composer-title",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "w-full sm:max-w-md max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
							id: "sms-composer-title",
							className: "text-base font-bold text-[#11221B] truncate",
							children: "অভিভাবককে SMS পাঠান"
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
							className: "text-xs text-[#687E76] truncate",
							children: [
								student.guardianName,
								" (",
								student.guardianRelation,
								") · ",
								student.phone
							]
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						"aria-label": "বন্ধ করুন",
						className: "w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "p-5 space-y-3.5 overflow-y-auto flex-1",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-2 gap-2 text-xs",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "p-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#687E76]",
									children: "পূর্বের বকেয়া"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "font-bold font-mono text-[#B91C1C] mt-0.5",
									children: formatCurrency(ledger.previousTuitionDue)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "p-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#687E76]",
									children: "চলতি মাসের বেতন বাকি"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "font-bold font-mono text-[#B91C1C] mt-0.5",
									children: formatCurrency(ledger.currentMonthTuitionDue)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "p-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#687E76]",
									children: "অন্যান্য ফি বাকি"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "font-bold font-mono text-[#B45309] mt-0.5",
									children: formatCurrency(ledger.otherFeesDue)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "p-2.5 rounded-xl bg-[#E3F2EC] border border-[#0F6B50]/20",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#0B533E]",
									children: "মোট পরিশোধযোগ্য"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "font-bold font-mono text-[#0B533E] mt-0.5",
									children: formatCurrency(ledger.totalDueAll)
								})]
							})
						]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
							htmlFor: "sms-body-input",
							className: "text-xs font-semibold text-[#445C53]",
							children: "মেসেজ (পাঠানোর আগে ইচ্ছামতো সম্পাদনা করুন)"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
							id: "sms-body-input",
							rows: 5,
							value: message,
							onChange: (e) => setMessage(e.target.value),
							className: "w-full p-3 rounded-xl border border-[#DCE6E1] text-sm leading-relaxed text-[#11221B] outline-none focus:border-[#0F6B50]"
						})]
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "p-4 border-t border-[#EAF2EE] grid grid-cols-3 gap-2 shrink-0 bg-white",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("a", {
							href: `tel:${student.phone}`,
							className: "min-h-[44px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-xs font-semibold flex items-center justify-center gap-1",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Phone, { className: "w-4 h-4 shrink-0" }), "কল"]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: handleCopy,
							className: "min-h-[44px] rounded-xl bg-white border border-[#DCE6E1] text-[#445C53] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Copy, { className: "w-4 h-4 shrink-0" }), "কপি"]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("a", {
							href: smsHref,
							onClick: () => {
								onToast("SMS অ্যাপ খোলা হচ্ছে...");
								onClose();
							},
							className: "min-h-[44px] rounded-xl bg-[#0F6B50] text-white text-xs font-bold flex items-center justify-center gap-1",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(MessageSquare, { className: "w-4 h-4 shrink-0" }), "পাঠান"]
						})
					]
				})
			]
		})
	});
}
// src/hooks/usePWAInstall.ts
function usePWAInstall() {
	const [deferredPrompt, setDeferredPrompt] = import_react.useState(null);
	const [isInstalled, setIsInstalled] = import_react.useState(false);
	const [isIOS, setIsIOS] = import_react.useState(false);
	import_react.useEffect(() => {
		const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
		setIsInstalled(isStandalone);
		const ua = window.navigator.userAgent.toLowerCase();
		setIsIOS(/iphone|ipad|ipod/.test(ua));
		const onBeforeInstall = (e) => {
			e.preventDefault();
			setDeferredPrompt(e);
		};
		const onInstalled = () => {
			setIsInstalled(true);
			setDeferredPrompt(null);
		};
		window.addEventListener("beforeinstallprompt", onBeforeInstall);
		window.addEventListener("appinstalled", onInstalled);
		return () => {
			window.removeEventListener("beforeinstallprompt", onBeforeInstall);
			window.removeEventListener("appinstalled", onInstalled);
		};
	}, []);
	const install = async () => {
		if (!deferredPrompt) return false;
		await deferredPrompt.prompt();
		const { outcome } = await deferredPrompt.userChoice;
		if (outcome === "accepted") {
			setIsInstalled(true);
			setDeferredPrompt(null);
			return true;
		}
		return false;
	};
	return {
		isInstallable: Boolean(deferredPrompt),
		isInstalled,
		isIOS,
		install
	};
}
function useOnlineStatus() {
	const [isOnline, setIsOnline] = import_react.useState(typeof navigator !== "undefined" ? navigator.onLine : true);
	import_react.useEffect(() => {
		const onOnline = () => setIsOnline(true);
		const onOffline = () => setIsOnline(false);
		window.addEventListener("online", onOnline);
		window.addEventListener("offline", onOffline);
		return () => {
			window.removeEventListener("online", onOnline);
			window.removeEventListener("offline", onOffline);
		};
	}, []);
	return isOnline;
}
// src/components/layout/AppShell.tsx
var NAV_ITEMS = [
	{
		id: "home",
		label: "হোম",
		icon: House
	},
	{
		id: "students",
		label: "শিক্ষার্থী",
		icon: Users
	},
	{
		id: "batches",
		label: "ব্যাচ",
		icon: BookOpen
	},
	{
		id: "accounts",
		label: "হিসাব",
		icon: Wallet
	},
	{
		id: "more",
		label: "আরও",
		icon: Settings
	}
];
function AppShell({ settings, activeTab, onTabChange, notificationCount, onOpenNotifications, children }) {
	const isOnline = useOnlineStatus();
	const logoSrc = settings.logoDataUrl || "/hishabi-logo.png";
	const displayName = settings.centerName || "হিসাবি";
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "min-h-screen bg-[#F4F7F5] text-[#11221B] flex flex-col lg:flex-row",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("aside", {
				className: "hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#DCE6E1] z-30 no-print",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "px-5 pt-6 pb-5 border-b border-[#EAF2EE]",
						children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center gap-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("img", {
								src: logoSrc,
								alt: `${APP_NAME_BN} (${APP_NAME_EN})`,
								className: "w-10 h-10 rounded-xl object-contain bg-white border border-[#DCE6E1] shrink-0"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
									className: "text-base font-bold text-[#11221B] truncate",
									children: displayName
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs text-[#687E76] truncate",
									children: settings.activeMonthLabel
								})]
							})]
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("nav", {
						"aria-label": "ডেস্কটপ মেনু",
						className: "flex-1 p-3 space-y-1",
						children: NAV_ITEMS.map((item) => {
							const Icon = item.icon;
							const active = activeTab === item.id;
							return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: () => onTabChange(item.id),
								"aria-current": active ? "page" : void 0,
								className: `w-full flex items-center gap-3 px-4 min-h-[46px] rounded-xl text-sm transition-colors cursor-pointer ${active ? "bg-[#E3F2EC] text-[#0B533E] font-bold" : "text-[#445C53] hover:bg-[#F4F7F5] font-medium"}`,
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Icon, {
									className: "w-5 h-5 shrink-0",
									strokeWidth: active ? 2.4 : 1.9
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "whitespace-nowrap",
									children: item.label
								})]
							}, item.id);
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "p-4 border-t border-[#EAF2EE] text-xs text-[#687E76]",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "font-semibold text-[#445C53] truncate",
							children: settings.directorName || `হিসাবি (Hishabi)`
						}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "mt-0.5 truncate",
							children: settings.address || "অফলাইন হিসাব ব্যবস্থাপনা"
						})]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex-1 lg:pl-64 flex flex-col min-h-screen",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("header", {
					className: "sticky top-0 z-20 h-14 bg-[#F4F7F5]/95 backdrop-blur-md border-b border-[#DCE6E1] px-4 sm:px-6 flex items-center justify-between gap-4 no-print",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-2.5 min-w-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("img", {
							src: logoSrc,
							alt: `${APP_NAME_BN} (${APP_NAME_EN})`,
							className: "w-8 h-8 rounded-lg object-contain bg-white border border-[#DCE6E1] lg:hidden shrink-0"
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-[11px] text-[#687E76] leading-tight lg:hidden",
								children: settings.activeMonthLabel
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
								className: "text-base sm:text-lg font-bold text-[#11221B] truncate leading-tight",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "lg:hidden",
									children: displayName
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "hidden lg:inline",
									children: [
										NAV_ITEMS.find((n) => n.id === activeTab)?.label,
										" · ",
										displayName
									]
								})]
							})]
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-2 shrink-0",
						children: [!isOnline && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEF3E2] text-[#B45309] text-xs font-semibold whitespace-nowrap",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(WifiOff, { className: "w-3.5 h-3.5" }), "অফলাইন"]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: onOpenNotifications,
							"aria-label": `নোটিফিকেশন সেন্টার (${notificationCount}টি)`,
							className: "relative w-10 h-10 rounded-full bg-white border border-[#DCE6E1] flex items-center justify-center text-[#11221B] hover:bg-[#EAF2EE] transition-colors cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Bell, { className: "w-4.5 h-4.5" }), notificationCount > 0 && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B91C1C] text-white text-[10px] font-bold flex items-center justify-center font-mono tabular-nums",
								children: notificationCount > 99 ? "99+" : notificationCount
							})]
						})]
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("main", {
					className: "flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-24 lg:pb-8",
					children
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("nav", {
				"aria-label": "প্রধান নেভিগেশন",
				className: "lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#DCE6E1] grid grid-cols-5 items-center px-1 pt-1.5 pb-safe no-print",
				children: NAV_ITEMS.map((item) => {
					const Icon = item.icon;
					const active = activeTab === item.id;
					return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => onTabChange(item.id),
						"aria-current": active ? "page" : void 0,
						className: "flex flex-col items-center justify-center min-h-[54px] gap-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F6B50] rounded-xl",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: `flex items-center justify-center w-14 h-7 rounded-full transition-colors duration-150 ${active ? "bg-[#E3F2EC] text-[#0B533E]" : "text-[#687E76]"}`,
							children: /* @__PURE__ */ import_jsx_runtime.jsx(Icon, {
								className: "w-5 h-5",
								strokeWidth: active ? 2.4 : 1.9
							})
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: `text-[11px] leading-none whitespace-nowrap ${active ? "text-[#0B533E] font-bold" : "text-[#687E76] font-medium"}`,
							children: item.label
						})]
					}, item.id);
				})
			})
		]
	});
}
// src/components/common/ConfirmDialog.tsx
function ConfirmDialog({ title, description, confirmLabel, cancelLabel = "বাতিল", danger = true, onConfirm, onCancel }) {
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#11221B]/45 backdrop-blur-xs no-print",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "confirm-dialog-title",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "w-full max-w-sm bg-white rounded-2xl border border-[#DCE6E1] p-5 shadow-xl space-y-4",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-start justify-between gap-3",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-2.5",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: `w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${danger ? "bg-[#FEECEC] text-[#B91C1C]" : "bg-[#E3F2EC] text-[#0F6B50]"}`,
							children: /* @__PURE__ */ import_jsx_runtime.jsx(TriangleAlert, { className: "w-5 h-5" })
						}), /* @__PURE__ */ import_jsx_runtime.jsx("h2", {
							id: "confirm-dialog-title",
							className: "text-base font-bold text-[#11221B]",
							children: title
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onCancel,
						"aria-label": "বন্ধ করুন",
						className: "w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "text-sm text-[#445C53] leading-relaxed",
					children: description
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "grid grid-cols-2 gap-2.5 pt-1",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onCancel,
						className: "min-h-[44px] px-4 rounded-xl text-sm font-semibold bg-[#EAF2EE] text-[#11221B] hover:bg-[#DCE6E1] transition-colors cursor-pointer",
						children: cancelLabel
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onConfirm,
						className: `min-h-[44px] px-4 rounded-xl text-sm font-bold text-white transition-opacity hover:opacity-90 cursor-pointer ${danger ? "bg-[#B91C1C]" : "bg-[#0F6B50]"}`,
						children: confirmLabel
					})]
				})
			]
		})
	});
}
// src/components/views/AccountsView.tsx
var SUB_TABS = [
	{
		id: "collect",
		label: "পেমেন্ট"
	},
	{
		id: "other_fees",
		label: "অন্যান্য ফি"
	},
	{
		id: "ledger",
		label: "লেজার"
	},
	{
		id: "expenses",
		label: "আয়-ব্যয়"
	},
	{
		id: "reports",
		label: "রিপোর্ট"
	}
];
function downloadTextFile(content, filename, mime = "text/csv;charset=utf-8;") {
	const blob = new Blob([content], { type: mime });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
	URL.revokeObjectURL(url);
}
function AccountsView({ data, summary, classSummaries, batchSummaries, subTab, onSubTabChange, preselectedPayment, onClearPreselectedPayment, onRecordPayment, onReversePayment, onCreateOtherFee, onDeleteOtherFee, onAddExpense, onDeleteExpense, onOpenReceipt, onSelectStudent, onToast }) {
	const activeStudents = import_react.useMemo(() => data.students.filter((s) => s.active), [data.students]);
	const [selectedStudentId, setSelectedStudentId] = import_react.useState(activeStudents[0]?.id || data.students[0]?.id || "");
	const [feeType, setFeeType] = import_react.useState("tuition");
	const [monthLabel, setMonthLabel] = import_react.useState(data.settings.activeMonthLabel);
	const [selectedOtherFeeId, setSelectedOtherFeeId] = import_react.useState("");
	const [amount, setAmount] = import_react.useState("");
	const [method, setMethod] = import_react.useState("cash");
	const [mobileProvider, setMobileProvider] = import_react.useState("bKash");
	const [transactionId, setTransactionId] = import_react.useState("");
	const [dateISO, setDateISO] = import_react.useState(getTodayISO());
	const [note, setNote] = import_react.useState("");
	const [payError, setPayError] = import_react.useState(null);
	const [confirmReverseId, setConfirmReverseId] = import_react.useState(null);
	const [ofTitle, setOfTitle] = import_react.useState("");
	const [ofCategory, setOfCategory] = import_react.useState("পরীক্ষার ফি");
	const [ofAmount, setOfAmount] = import_react.useState("");
	const [ofScope, setOfScope] = import_react.useState("batch");
	const [ofTargetId, setOfTargetId] = import_react.useState(data.batches[0]?.id || "");
	const [ofDueDate, setOfDueDate] = import_react.useState("");
	const [ofNote, setOfNote] = import_react.useState("");
	const [ofError, setOfError] = import_react.useState(null);
	const [confirmDeleteOtherFee, setConfirmDeleteOtherFee] = import_react.useState(null);
	const [ledgerTab, setLedgerTab] = import_react.useState("all");
	const [ledgerQuery, setLedgerQuery] = import_react.useState("");
	const [expTitle, setExpTitle] = import_react.useState("");
	const [expCategory, setExpCategory] = import_react.useState("প্রিন্ট ও শিট");
	const [expAmount, setExpAmount] = import_react.useState("");
	const [expMethod, setExpMethod] = import_react.useState("cash");
	const [expProvider, setExpProvider] = import_react.useState("bKash");
	const [expDateISO, setExpDateISO] = import_react.useState(getTodayISO());
	const [expNote, setExpNote] = import_react.useState("");
	const [expError, setExpError] = import_react.useState(null);
	const [confirmDeleteExpenseId, setConfirmDeleteExpenseId] = import_react.useState(null);
	const selectedStudent = import_react.useMemo(() => data.students.find((s) => s.id === selectedStudentId) || activeStudents[0] || data.students[0], [
		data.students,
		activeStudents,
		selectedStudentId
	]);
	const selectedLedger = import_react.useMemo(() => selectedStudent ? computeStudentLedgerSummary(data, selectedStudent) : null, [data, selectedStudent]);
	const studentOtherFees = import_react.useMemo(() => {
		if (!selectedStudent) return [];
		const assignedIds = new Set(selectedLedger?.otherFeeDetails.map((d) => d.feeItem.id) || []);
		const assigned = selectedLedger?.otherFeeDetails || [];
		const unassigned = data.otherFeeItems.filter((f) => !assignedIds.has(f.id)).map((f) => ({
			feeItem: f,
			totalAmount: f.amount,
			paidAmount: f.paidByStudent[selectedStudent.id] || 0,
			dueAmount: Math.max(0, f.amount - (f.paidByStudent[selectedStudent.id] || 0))
		}));
		return [...assigned, ...unassigned];
	}, [
		selectedStudent,
		selectedLedger,
		data.otherFeeItems
	]);
	import_react.useEffect(() => {
		if (!preselectedPayment) return;
		setSelectedStudentId(preselectedPayment.studentId);
		setFeeType(preselectedPayment.feeType);
		if (preselectedPayment.feeType === "other" && preselectedPayment.otherFeeId) {
			setSelectedOtherFeeId(preselectedPayment.otherFeeId);
			const feeObj = data.otherFeeItems.find((f) => f.id === preselectedPayment.otherFeeId);
			if (feeObj) {
				const paid = feeObj.paidByStudent[preselectedPayment.studentId] || 0;
				const due = Math.max(0, feeObj.amount - paid);
				setAmount(due > 0 ? String(due) : String(feeObj.amount));
			}
		} else if (preselectedPayment.feeType === "tuition") {
			const stu = data.students.find((s) => s.id === preselectedPayment.studentId);
			if (stu) {
				const tuitionDue = Math.max(0, stu.monthlyFee - stu.paidThisMonth) + Math.max(0, stu.previousDue);
				setAmount(tuitionDue > 0 ? String(tuitionDue) : String(stu.monthlyFee));
			}
		}
		setPayError(null);
		onClearPreselectedPayment();
	}, [preselectedPayment]);
	import_react.useEffect(() => {
		if (feeType !== "other") return;
		if (selectedOtherFeeId && studentOtherFees.some((d) => d.feeItem.id === selectedOtherFeeId)) return;
		const firstDue = studentOtherFees.find((d) => d.dueAmount > 0) || studentOtherFees[0];
		setSelectedOtherFeeId(firstDue?.feeItem.id || "");
	}, [
		feeType,
		studentOtherFees,
		selectedOtherFeeId
	]);
	const currentSelectedOtherFeeDue = import_react.useMemo(() => {
		const match = studentOtherFees.find((d) => d.feeItem.id === selectedOtherFeeId);
		return match ? match.dueAmount : 0;
	}, [studentOtherFees, selectedOtherFeeId]);
	const handleScopeChange = (nextScope) => {
		setOfScope(nextScope);
		if (nextScope === "batch") setOfTargetId(data.batches[0]?.id || "");
		else if (nextScope === "class") setOfTargetId(data.classes[0]?.id || "");
		else setOfTargetId(activeStudents[0]?.id || data.students[0]?.id || "");
	};
	const handleSubmitPayment = (e) => {
		e.preventDefault();
		setPayError(null);
		try {
			const receipt = onRecordPayment({
				studentId: selectedStudent?.id || "",
				amount,
				feeType,
				monthLabel,
				otherFeeId: feeType === "other" ? selectedOtherFeeId : void 0,
				method,
				mobileProvider: method === "mobile_banking" ? mobileProvider : void 0,
				transactionId: method === "mobile_banking" ? transactionId : void 0,
				dateISO,
				note
			});
			setAmount("");
			setTransactionId("");
			setNote("");
			onOpenReceipt(receipt);
		} catch (err) {
			setPayError(err instanceof Error ? err.message : "পেমেন্ট সংরক্ষণে সমস্যা হয়েছে।");
		}
	};
	const handleSubmitOtherFee = (e) => {
		e.preventDefault();
		setOfError(null);
		if (!ofTitle.trim()) {
			setOfError("ফি-এর নাম / শিরোনাম লিখুন।");
			return;
		}
		const parsed = Number(ofAmount.replace(/[৳,\s]/g, ""));
		if (!Number.isFinite(parsed) || parsed <= 0) {
			setOfError("সঠিক টাকার পরিমাণ লিখুন।");
			return;
		}
		if (!ofTargetId) {
			setOfError("যাদের জন্য ফি প্রযোজ্য তাদের নির্বাচন করুন।");
			return;
		}
		onCreateOtherFee({
			title: ofTitle.trim(),
			category: ofCategory,
			amount: Math.round(parsed),
			assignedScope: ofScope,
			targetId: ofTargetId,
			dueDateISO: ofDueDate || void 0,
			note: ofNote.trim() || void 0
		});
		setOfTitle("");
		setOfAmount("");
		setOfDueDate("");
		setOfNote("");
	};
	const handleSubmitExpense = (e) => {
		e.preventDefault();
		setExpError(null);
		if (!expTitle.trim()) {
			setExpError("খরচের বিবরণ লিখুন।");
			return;
		}
		const parsed = Number(expAmount.replace(/[৳,\s]/g, ""));
		if (!Number.isFinite(parsed) || parsed <= 0) {
			setExpError("সঠিক টাকার পরিমাণ লিখুন।");
			return;
		}
		onAddExpense({
			title: expTitle.trim(),
			category: expCategory,
			amount: Math.round(parsed),
			method: expMethod,
			mobileProvider: expMethod === "mobile_banking" ? expProvider : void 0,
			dateISO: expDateISO,
			note: expNote.trim() || void 0
		});
		setExpTitle("");
		setExpAmount("");
		setExpNote("");
	};
	const filteredLedgerPayments = import_react.useMemo(() => {
		const q = ledgerQuery.trim().toLowerCase();
		return data.payments.filter((p) => {
			if (ledgerTab === "tuition" && p.feeType !== "tuition") return false;
			if (ledgerTab === "other" && p.feeType !== "other") return false;
			if (!q) return true;
			return p.studentNameSnapshot.toLowerCase().includes(q) || p.categoryLabel.toLowerCase().includes(q) || p.receiptNo.toLowerCase().includes(q) || (p.mobileProvider || "").toLowerCase().includes(q) || (p.transactionId || "").toLowerCase().includes(q) || (p.note || "").toLowerCase().includes(q);
		});
	}, [
		data.payments,
		ledgerTab,
		ledgerQuery
	]);
	const monthSelectOptions = import_react.useMemo(() => {
		const set = /* @__PURE__ */ new Set([data.settings.activeMonthLabel, ...MONTH_OPTIONS]);
		return Array.from(set);
	}, [data.settings.activeMonthLabel]);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5 no-print",
				children: SUB_TABS.map((t) => {
					const active = subTab === t.id;
					return /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => onSubTabChange(t.id),
						className: `px-2.5 sm:px-4 min-h-[38px] sm:min-h-[40px] rounded-xl text-[11px] sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${active ? "bg-[#0F6B50] text-white" : "bg-white border border-[#DCE6E1] text-[#445C53] hover:bg-[#EAF2EE]"}`,
						children: t.label
					}, t.id);
				})
			}),
			subTab === "collect" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-4 items-start",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					onSubmit: handleSubmitPayment,
					className: "lg:col-span-6 bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-4",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
								className: "text-base font-bold text-[#11221B]",
								children: "পেমেন্ট গ্রহণ ও রেকর্ড"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#687E76] mt-0.5",
								children: "শুধু হিসাব সংরক্ষণের জন্য — কোনো অনলাইন গেটওয়ে নয়।"
							})] }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "w-9 h-9 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(CreditCard, { className: "w-4.5 h-4.5" })
							})]
						}),
						payError && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "p-3 rounded-xl bg-[#FEECEC] text-[#B91C1C] text-xs font-medium",
							children: payError
						}),
						activeStudents.length === 0 && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "p-3 rounded-xl bg-[#FEF3E2] text-[#B45309] text-xs font-medium",
							children: "এখনো কোনো সক্রিয় শিক্ষার্থী নেই। পেমেন্ট এন্ট্রি করতে আগে ক্লাস, ব্যাচ ও শিক্ষার্থী যোগ করুন।"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "sm:col-span-2 space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "pay-student",
									className: "text-xs font-semibold text-[#445C53]",
									children: "শিক্ষার্থীর নাম"
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "relative",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("select", {
										id: "pay-student",
										value: selectedStudent?.id || "",
										onChange: (e) => {
											setSelectedStudentId(e.target.value);
											setPayError(null);
										},
										className: "w-full min-h-[44px] pl-3 pr-9 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] appearance-none outline-none focus:border-[#0F6B50]",
										children: activeStudents.map((s) => /* @__PURE__ */ import_jsx_runtime.jsxs("option", {
											value: s.id,
											children: [
												s.name,
												" (",
												s.className,
												")"
											]
										}, s.id))
									}), /* @__PURE__ */ import_jsx_runtime.jsx(ChevronDown, { className: "w-4 h-4 text-[#687E76] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" })]
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "pay-date",
									className: "text-xs font-semibold text-[#445C53]",
									children: "তারিখ"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "pay-date",
									type: "date",
									value: dateISO,
									onChange: (e) => setDateISO(e.target.value),
									className: "w-full min-h-[44px] px-3 rounded-xl border border-[#DCE6E1] text-xs sm:text-sm font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
								})]
							})]
						}),
						selectedStudent && selectedLedger && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-3 gap-2 p-3 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] text-xs",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#687E76]",
									children: "বেতন বাকি"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: `font-bold font-mono tabular-nums mt-0.5 ${selectedLedger.totalTuitionDue > 0 ? "text-[#B91C1C]" : "text-[#0F6B50]"}`,
									children: formatCurrency(selectedLedger.totalTuitionDue)
								})] }),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#687E76]",
									children: "অন্যান্য ফি বাকি"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: `font-bold font-mono tabular-nums mt-0.5 ${selectedLedger.otherFeesDue > 0 ? "text-[#B45309]" : "text-[#0F6B50]"}`,
									children: formatCurrency(selectedLedger.otherFeesDue)
								})] }),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#687E76]",
									children: "মোট বকেয়া"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: `font-bold font-mono tabular-nums mt-0.5 ${selectedLedger.totalDueAll > 0 ? "text-[#11221B]" : "text-[#0F6B50]"}`,
									children: formatCurrency(selectedLedger.totalDueAll)
								})] })
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs font-semibold text-[#445C53]",
								children: "ফি-এর ধরন (আলাদা লেজার)"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "grid grid-cols-2 gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setFeeType("tuition"),
									className: `min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${feeType === "tuition" ? "bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]" : "bg-white border-[#DCE6E1] text-[#445C53]"}`,
									children: "মাসিক বেতন (Tuition)"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setFeeType("other"),
									className: `min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${feeType === "other" ? "bg-[#FEF3E2] border-[#B45309] text-[#B45309]" : "bg-white border-[#DCE6E1] text-[#445C53]"}`,
									children: "অন্যান্য ফি (Other Fee)"
								})]
							})]
						}),
						feeType === "tuition" ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
								htmlFor: "pay-month",
								className: "text-xs font-semibold text-[#445C53]",
								children: "মাস নির্বাচন"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "relative",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("select", {
									id: "pay-month",
									value: monthLabel,
									onChange: (e) => setMonthLabel(e.target.value),
									className: "w-full min-h-[44px] pl-3 pr-9 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] appearance-none outline-none focus:border-[#0F6B50]",
									children: monthSelectOptions.map((m) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
										value: m,
										children: m
									}, m))
								}), /* @__PURE__ */ import_jsx_runtime.jsx(ChevronDown, { className: "w-4 h-4 text-[#687E76] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" })]
							})]
						}) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
								htmlFor: "pay-other-fee",
								className: "text-xs font-semibold text-[#445C53]",
								children: "নির্ধারিত অন্যান্য ফি"
							}), studentOtherFees.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "p-3 rounded-xl bg-[#FEF3E2] text-[#B45309] text-xs flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "কোনো অন্যান্য ফি তৈরি করা নেই।" }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => onSubTabChange("other_fees"),
									className: "font-bold underline cursor-pointer shrink-0",
									children: "ফি তৈরি করুন"
								})]
							}) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "relative",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("select", {
									id: "pay-other-fee",
									value: selectedOtherFeeId,
									onChange: (e) => {
										setSelectedOtherFeeId(e.target.value);
										const match = studentOtherFees.find((d) => d.feeItem.id === e.target.value);
										if (match && match.dueAmount > 0) setAmount(String(match.dueAmount));
									},
									className: "w-full min-h-[44px] pl-3 pr-9 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] appearance-none outline-none focus:border-[#0F6B50]",
									children: studentOtherFees.map((d) => /* @__PURE__ */ import_jsx_runtime.jsxs("option", {
										value: d.feeItem.id,
										children: [
											d.feeItem.title,
											" — বাকি ",
											formatCurrency(d.dueAmount)
										]
									}, d.feeItem.id))
								}), /* @__PURE__ */ import_jsx_runtime.jsx(ChevronDown, { className: "w-4 h-4 text-[#687E76] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" })]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "pay-amount",
									className: "text-xs font-semibold text-[#445C53]",
									children: "টাকার পরিমাণ (৳)"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "pay-amount",
									type: "number",
									inputMode: "numeric",
									min: 1,
									placeholder: "যেমন: 1500",
									value: amount,
									onChange: (e) => setAmount(e.target.value),
									className: "w-full min-h-[46px] px-3.5 rounded-xl border border-[#DCE6E1] text-base font-bold font-mono tabular-nums text-[#11221B] outline-none focus:border-[#0F6B50]"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex flex-wrap gap-1.5",
									children: [
										feeType === "tuition" && selectedLedger && selectedLedger.totalTuitionDue > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => setAmount(String(selectedLedger.totalTuitionDue)),
											className: "px-2.5 py-1 rounded-lg bg-[#E3F2EC] text-[#0B533E] text-xs font-semibold font-mono cursor-pointer",
											children: [
												"পূর্ণ বকেয়া (",
												formatCurrency(selectedLedger.totalTuitionDue),
												")"
											]
										}),
										feeType === "other" && currentSelectedOtherFeeDue > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => setAmount(String(currentSelectedOtherFeeDue)),
											className: "px-2.5 py-1 rounded-lg bg-[#FEF3E2] text-[#B45309] text-xs font-semibold font-mono cursor-pointer",
											children: [
												"পূর্ণ বাকি (",
												formatCurrency(currentSelectedOtherFeeDue),
												")"
											]
										}),
										[
											500,
											1e3,
											1500
										].map((v) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => setAmount(String(v)),
											className: "px-2.5 py-1 rounded-lg bg-[#F4F7F5] border border-[#DCE6E1] text-[#445C53] text-xs font-semibold font-mono cursor-pointer",
											children: ["৳ ", v]
										}, v))
									]
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-2.5",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs font-semibold text-[#445C53]",
									children: "পেমেন্ট মাধ্যম"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "grid grid-cols-2 gap-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => setMethod("cash"),
										className: `min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${method === "cash" ? "bg-[#0F6B50] border-[#0F6B50] text-white" : "bg-white border-[#DCE6E1] text-[#445C53]"}`,
										children: "Cash (নগদ)"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => setMethod("mobile_banking"),
										className: `min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${method === "mobile_banking" ? "bg-[#0F6B50] border-[#0F6B50] text-white" : "bg-white border-[#DCE6E1] text-[#445C53]"}`,
										children: "Mobile Banking"
									})]
								}),
								method === "mobile_banking" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "p-3 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] space-y-3",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "grid grid-cols-2 gap-1.5",
										children: MOBILE_PROVIDERS.map((p) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => setMobileProvider(p.id),
											className: `min-h-[36px] px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${mobileProvider === p.id ? "bg-white border-[#0F6B50] text-[#0B533E]" : "bg-white/60 border-[#DCE6E1] text-[#687E76]"}`,
											children: p.label
										}, p.id))
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "space-y-1",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											htmlFor: "pay-trx",
											className: "text-xs font-semibold text-[#445C53]",
											children: "Transaction ID (ঐচ্ছিক)"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
											id: "pay-trx",
											type: "text",
											placeholder: "যেমন: BKX90821A",
											value: transactionId,
											onChange: (e) => setTransactionId(e.target.value),
											className: "w-full min-h-[40px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-xs sm:text-sm font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
										})]
									})]
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
								htmlFor: "pay-note",
								className: "text-xs font-semibold text-[#445C53]",
								children: "রেফারেন্স / নোট (ঐচ্ছিক)"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								id: "pay-note",
								type: "text",
								placeholder: "যেমন: বাকি টাকা আগামী সপ্তাহে",
								value: note,
								onChange: (e) => setNote(e.target.value),
								className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "submit",
							className: "w-full min-h-[48px] rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold transition-colors cursor-pointer",
							children: "পেমেন্ট সংরক্ষণ ও রশিদ তৈরি করুন"
						})
					]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "lg:col-span-6 bg-white rounded-2xl border border-[#DCE6E1] overflow-hidden",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "px-4 py-3.5 border-b border-[#EAF2EE] flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
							className: "text-sm font-bold text-[#11221B]",
							children: "সাম্প্রতিক রশিদ সমূহ"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => onSubTabChange("ledger"),
							className: "text-xs font-semibold text-[#0F6B50] hover:underline cursor-pointer",
							children: "পূর্ণ লেজার দেখুন"
						})]
					}), data.payments.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "p-6 text-center text-sm text-[#687E76]",
						children: "এখনো কোনো পেমেন্ট এন্ট্রি হয়নি।"
					}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "divide-y divide-[#EAF2EE] max-h-[600px] overflow-y-auto",
						children: data.payments.slice(0, 12).map((p) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "px-4 py-3 flex items-start justify-between gap-3 hover:bg-[#F4F7F5]/60 transition-colors",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "min-w-0 flex-1",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center gap-2 flex-wrap",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => onSelectStudent(p.studentId),
											className: "text-sm font-semibold text-[#11221B] hover:text-[#0F6B50] truncate cursor-pointer",
											children: p.studentNameSnapshot
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: `px-1.5 py-0.5 rounded text-[10px] font-semibold ${p.feeType === "tuition" ? "bg-[#E3F2EC] text-[#0B533E]" : "bg-[#FEF3E2] text-[#B45309]"}`,
											children: p.feeType === "tuition" ? "বেতন" : "অন্যান্য"
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
										className: "text-xs text-[#687E76] mt-0.5 truncate",
										children: [
											p.categoryLabel,
											" · ",
											getShortMethodBn(p.method, p.mobileProvider),
											p.transactionId ? ` · ${p.transactionId}` : ""
										]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
										className: "text-[11px] text-[#687E76] font-mono mt-0.5",
										children: [
											p.receiptNo,
											" · ",
											p.dateLabel
										]
									})
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex flex-col items-end gap-1.5 shrink-0",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-sm font-bold font-mono tabular-nums text-[#0F6B50]",
									children: formatCurrency(p.amount)
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-1.5",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => onOpenReceipt(p),
										className: "px-2 py-1 rounded-lg bg-[#EAF2EE] text-[#0B533E] text-[11px] font-semibold flex items-center gap-1 cursor-pointer",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Receipt, { className: "w-3 h-3" }), "রশিদ"]
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => setConfirmReverseId(p.id),
										"aria-label": "পেমেন্ট বাতিল করুন",
										className: "w-7 h-7 rounded-lg bg-[#FEECEC] text-[#B91C1C] flex items-center justify-center cursor-pointer",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3.5 h-3.5" })
									})]
								})]
							})]
						}, p.id))
					})]
				})]
			}),
			subTab === "other_fees" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-4 items-start",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					onSubmit: handleSubmitOtherFee,
					className: "lg:col-span-5 bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-3.5",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
							className: "text-base font-bold text-[#11221B]",
							children: "নতুন অন্যান্য ফি তৈরি ও Assign"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#687E76] mt-0.5",
							children: "মাসিক বেতন থেকে সম্পূর্ণ আলাদা খাত হিসেবে হিসাব থাকবে।"
						})] }),
						ofError && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "p-3 rounded-xl bg-[#FEECEC] text-[#B91C1C] text-xs font-medium",
							children: ofError
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
								htmlFor: "of-title",
								className: "text-xs font-semibold text-[#445C53]",
								children: "ফি-এর শিরোনাম"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								id: "of-title",
								type: "text",
								placeholder: "যেমন: বার্ষিক পরীক্ষার ফি ২০২৬",
								value: ofTitle,
								onChange: (e) => setOfTitle(e.target.value),
								className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "of-cat",
									className: "text-xs font-semibold text-[#445C53]",
									children: "ক্যাটাগরি"
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "relative",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("select", {
										id: "of-cat",
										value: ofCategory,
										onChange: (e) => setOfCategory(e.target.value),
										className: "w-full min-h-[42px] pl-3 pr-8 rounded-xl border border-[#DCE6E1] bg-white text-xs sm:text-sm text-[#11221B] appearance-none outline-none focus:border-[#0F6B50]",
										children: OTHER_FEE_CATEGORIES.map((c) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
											value: c,
											children: c
										}, c))
									}), /* @__PURE__ */ import_jsx_runtime.jsx(ChevronDown, { className: "w-4 h-4 text-[#687E76] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" })]
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "of-amount",
									className: "text-xs font-semibold text-[#445C53]",
									children: "পরিমাণ (৳)"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "of-amount",
									type: "number",
									inputMode: "numeric",
									min: 1,
									placeholder: "300",
									value: ofAmount,
									onChange: (e) => setOfAmount(e.target.value),
									className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-1.5",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs font-semibold text-[#445C53]",
									children: "কাদের জন্য প্রযোজ্য (Assign)"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "grid grid-cols-3 gap-1.5",
									children: [
										{
											id: "batch",
											label: "ব্যাচ"
										},
										{
											id: "class",
											label: "ক্লাস"
										},
										{
											id: "student",
											label: "শিক্ষার্থী"
										}
									].map((s) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => handleScopeChange(s.id),
										className: `min-h-[38px] rounded-xl text-xs font-semibold border cursor-pointer ${ofScope === s.id ? "bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]" : "bg-white border-[#DCE6E1] text-[#445C53]"}`,
										children: s.label
									}, s.id))
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "relative",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("select", {
										"aria-label": "টার্গেট নির্বাচন",
										value: ofTargetId,
										onChange: (e) => setOfTargetId(e.target.value),
										className: "w-full min-h-[42px] pl-3 pr-8 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] appearance-none outline-none focus:border-[#0F6B50]",
										children: [
											ofScope === "batch" && data.batches.map((b) => /* @__PURE__ */ import_jsx_runtime.jsxs("option", {
												value: b.id,
												children: [
													b.name,
													" (",
													b.className,
													")"
												]
											}, b.id)),
											ofScope === "class" && data.classes.map((c) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
												value: c.id,
												children: c.name
											}, c.id)),
											ofScope === "student" && activeStudents.map((s) => /* @__PURE__ */ import_jsx_runtime.jsxs("option", {
												value: s.id,
												children: [
													s.name,
													" (",
													s.className,
													")"
												]
											}, s.id))
										]
									}), /* @__PURE__ */ import_jsx_runtime.jsx(ChevronDown, { className: "w-4 h-4 text-[#687E76] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" })]
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "of-due",
									className: "text-xs font-semibold text-[#445C53]",
									children: "শেষ তারিখ (ঐচ্ছিক)"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "of-due",
									type: "date",
									value: ofDueDate,
									onChange: (e) => setOfDueDate(e.target.value),
									className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-xs font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "of-note",
									className: "text-xs font-semibold text-[#445C53]",
									children: "নোট (ঐচ্ছিক)"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "of-note",
									type: "text",
									placeholder: "সংক্ষিপ্ত তথ্য",
									value: ofNote,
									onChange: (e) => setOfNote(e.target.value),
									className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "submit",
							className: "w-full min-h-[44px] rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Plus, { className: "w-4 h-4" }), "ফি তৈরি ও Assign করুন"]
						})
					]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "lg:col-span-7 space-y-3",
					children: data.otherFeeItems.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "bg-white rounded-2xl border border-[#DCE6E1] p-8 text-center text-sm text-[#687E76]",
						children: "এখনো কোনো অন্যান্য ফি তৈরি করা হয়নি।"
					}) : data.otherFeeItems.map((item) => {
						const assignedCount = item.studentIds.length;
						const collected = item.studentIds.reduce((sum, sid) => sum + Math.min(item.amount, item.paidByStudent[sid] || 0), 0);
						const expected = assignedCount * item.amount;
						const dueTotal = Math.max(0, expected - collected);
						const unpaidIds = item.studentIds.filter((sid) => (item.paidByStudent[sid] || 0) < item.amount);
						const paidCount = assignedCount - unpaidIds.length;
						const pct = expected > 0 ? Math.round(collected / expected * 100) : 0;
						const scopeLabel = item.assignedScope === "batch" ? `ব্যাচ: ${getBatchName(data.batches, item.targetId)}` : item.assignedScope === "class" ? `ক্লাস: ${data.classes.find((c) => c.id === item.targetId)?.name || "—"}` : `শিক্ষার্থী: ${data.students.find((s) => s.id === item.targetId)?.name || "—"}`;
						return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bg-white rounded-2xl border border-[#DCE6E1] p-4 space-y-3",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-start justify-between gap-3",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "min-w-0",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex items-center gap-2 flex-wrap",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
													className: "px-2 py-0.5 rounded-md bg-[#FEF3E2] text-[#B45309] text-[11px] font-semibold",
													children: item.category
												}), item.dueDateISO && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "text-[11px] text-[#687E76] font-mono",
													children: ["শেষ: ", formatDateBn(item.dueDateISO)]
												})]
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
												className: "text-sm sm:text-base font-bold text-[#11221B] mt-1",
												children: item.title
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("p", {
												className: "text-xs text-[#687E76]",
												children: scopeLabel
											})
										]
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-start gap-2 shrink-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "text-right",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
												className: "text-sm font-bold font-mono tabular-nums text-[#11221B]",
												children: formatCurrency(item.amount)
											}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
												className: "text-[11px] text-[#687E76]",
												children: "জনপ্রতি"
											})]
										}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => setConfirmDeleteOtherFee(item),
											"aria-label": `${item.title} মুছুন`,
											className: "w-8 h-8 rounded-lg bg-[#FEECEC] text-[#B91C1C] flex items-center justify-center cursor-pointer",
											children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-4 h-4" })
										})]
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-1.5",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center justify-between text-xs font-mono tabular-nums",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
											className: "text-[#0F6B50] font-semibold",
											children: [
												"আদায়: ",
												formatCurrency(collected),
												" (",
												paidCount,
												"/",
												assignedCount,
												" জন)"
											]
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
											className: "text-[#B45309] font-semibold",
											children: ["বাকি: ", formatCurrency(dueTotal)]
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "h-2 rounded-full bg-[#EAF2EE] overflow-hidden",
										children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "h-full bg-[#0F6B50] rounded-full transition-all",
											style: { width: `${pct}%` }
										})
									})]
								}),
								unpaidIds.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "pt-2 border-t border-[#EAF2EE] flex flex-wrap gap-1.5",
									children: [unpaidIds.slice(0, 6).map((sid) => {
										const stu = data.students.find((s) => s.id === sid);
										if (!stu) return null;
										const rem = Math.max(0, item.amount - (item.paidByStudent[sid] || 0));
										return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => {
												setSelectedStudentId(sid);
												setFeeType("other");
												setSelectedOtherFeeId(item.id);
												setAmount(String(rem));
												onSubTabChange("collect");
											},
											className: "px-2.5 py-1 rounded-lg bg-[#F4F7F5] border border-[#DCE6E1] hover:border-[#0F6B50] text-[11px] font-medium text-[#11221B] cursor-pointer",
											children: [
												stu.name,
												" · ",
												formatCurrency(rem)
											]
										}, sid);
									}), unpaidIds.length > 6 && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "px-2 py-1 text-[11px] text-[#687E76]",
										children: [
											"+",
											unpaidIds.length - 6,
											" জন"
										]
									})]
								})
							]
						}, item.id);
					})
				})]
			}),
			subTab === "ledger" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "space-y-3",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bg-white rounded-2xl border border-[#DCE6E1] p-4 space-y-3 no-print",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "flex items-center gap-1.5 overflow-x-auto no-scrollbar",
								children: [
									{
										id: "all",
										label: "সব লেনদেন"
									},
									{
										id: "tuition",
										label: "মাসিক বেতন লেজার"
									},
									{
										id: "other",
										label: "অন্যান্য ফি লেজার"
									}
								].map((t) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setLedgerTab(t.id),
									className: `px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${ledgerTab === t.id ? "bg-[#0F6B50] text-white" : "bg-[#EAF2EE] text-[#445C53]"}`,
									children: t.label
								}, t.id))
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-2 shrink-0",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => {
										downloadTextFile(exportLedgerCSV(data), `ledger-${getTodayISO()}.csv`);
										onToast("লেজার CSV ডাউনলোড হয়েছে");
									},
									className: "px-3 min-h-[38px] rounded-xl bg-[#E3F2EC] text-[#0B533E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(FileSpreadsheet, { className: "w-3.5 h-3.5" }), "লেজার CSV"]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => window.print(),
									className: "px-3 min-h-[38px] rounded-xl bg-[#0F6B50] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Printer, { className: "w-3.5 h-3.5" }), "PDF / প্রিন্ট"]
								})]
							})]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "relative",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx(Search, { className: "w-4 h-4 text-[#687E76] absolute left-3 top-1/2 -translate-y-1/2" }),
								/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									type: "search",
									value: ledgerQuery,
									onChange: (e) => setLedgerQuery(e.target.value),
									placeholder: "নাম, রশিদ নং, খাত বা Transaction ID দিয়ে খুঁজুন...",
									className: "w-full min-h-[42px] pl-9 pr-9 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
								}),
								ledgerQuery && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setLedgerQuery(""),
									"aria-label": "সার্চ মুছুন",
									className: "w-7 h-7 rounded-lg flex items-center justify-center text-[#687E76] absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
								})
							]
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-3 gap-2.5",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "bg-white rounded-2xl border border-[#DCE6E1] p-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[11px] text-[#687E76]",
									children: "বেতন আদায়"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-sm sm:text-base font-bold font-mono tabular-nums text-[#0F6B50] mt-0.5",
									children: formatCurrency(summary.tuitionCollected)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "bg-white rounded-2xl border border-[#DCE6E1] p-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[11px] text-[#687E76]",
									children: "অন্যান্য ফি আদায়"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-sm sm:text-base font-bold font-mono tabular-nums text-[#B45309] mt-0.5",
									children: formatCurrency(summary.otherFeeCollected)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "bg-white rounded-2xl border border-[#DCE6E1] p-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[11px] text-[#687E76]",
									children: "সর্বমোট আদায়"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-sm sm:text-base font-bold font-mono tabular-nums text-[#11221B] mt-0.5",
									children: formatCurrency(summary.totalCollected)
								})]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bg-white rounded-2xl border border-[#DCE6E1] overflow-hidden print-surface",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "px-4 py-3 border-b border-[#EAF2EE] flex items-center justify-between",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h3", {
								className: "text-sm font-bold text-[#11221B]",
								children: [
									"আর্থিক লেজার (",
									filteredLedgerPayments.length,
									"টি এন্ট্রি)"
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "text-xs font-mono font-bold text-[#0F6B50] tabular-nums",
								children: formatCurrency(filteredLedgerPayments.reduce((sum, p) => sum + p.amount, 0))
							})]
						}), filteredLedgerPayments.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "p-8 text-center text-sm text-[#687E76]",
							children: "কোনো লেনদেন পাওয়া যায়নি।"
						}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "divide-y divide-[#EAF2EE]",
							children: filteredLedgerPayments.map((p) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "px-4 py-3 flex items-start justify-between gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "min-w-0 flex-1",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center gap-2 flex-wrap",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "text-sm font-semibold text-[#11221B]",
												children: p.studentNameSnapshot
											}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: `px-1.5 py-0.5 rounded text-[10px] font-semibold ${p.feeType === "tuition" ? "bg-[#E3F2EC] text-[#0B533E]" : "bg-[#FEF3E2] text-[#B45309]"}`,
												children: p.feeType === "tuition" ? "মাসিক বেতন" : "অন্যান্য ফি"
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
											className: "text-xs text-[#445C53] mt-0.5",
											children: [
												p.categoryLabel,
												" · ",
												p.monthLabel
											]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
											className: "text-[11px] text-[#687E76] mt-0.5",
											children: [
												getMethodDisplayBn(p.method, p.mobileProvider),
												p.transactionId ? ` · Trx: ${p.transactionId}` : "",
												p.note ? ` · ${p.note}` : ""
											]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
											className: "text-[11px] text-[#687E76] font-mono mt-0.5",
											children: [
												p.receiptNo,
												" · ",
												p.dateLabel
											]
										})
									]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex flex-col items-end gap-1.5 shrink-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "text-sm font-bold font-mono tabular-nums text-[#0F6B50]",
										children: formatCurrency(p.amount)
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => onOpenReceipt(p),
										className: "px-2 py-1 rounded-lg bg-[#EAF2EE] text-[#0B533E] text-[11px] font-semibold cursor-pointer no-print",
										children: "রশিদ"
									})]
								})]
							}, p.id))
						})]
					})
				]
			}),
			subTab === "expenses" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "grid grid-cols-3 gap-2.5",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bg-white rounded-2xl border border-[#DCE6E1] p-3.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#687E76]",
								children: "মোট আয়"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-sm sm:text-lg font-bold font-mono tabular-nums text-[#0F6B50] mt-1",
								children: formatCurrency(summary.totalCollected)
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bg-white rounded-2xl border border-[#DCE6E1] p-3.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#687E76]",
								children: "মোট খরচ"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-sm sm:text-lg font-bold font-mono tabular-nums text-[#B91C1C] mt-1",
								children: formatCurrency(summary.totalExpense)
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bg-[#0F6B50] text-white rounded-2xl p-3.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs opacity-85",
								children: "নিট উদ্বৃত্ত"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-sm sm:text-lg font-bold font-mono tabular-nums mt-1",
								children: formatCurrency(summary.netBalance)
							})]
						})
					]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "grid grid-cols-1 lg:grid-cols-12 gap-4 items-start",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
						onSubmit: handleSubmitExpense,
						className: "lg:col-span-5 bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-3",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
								className: "text-base font-bold text-[#11221B]",
								children: "নতুন খরচ যোগ করুন"
							}),
							expError && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "p-2.5 rounded-xl bg-[#FEECEC] text-[#B91C1C] text-xs font-medium",
								children: expError
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "exp-title",
									className: "text-xs font-semibold text-[#445C53]",
									children: "খরচের বিবরণ"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "exp-title",
									type: "text",
									placeholder: "যেমন: প্রশ্ন ফটোকপি",
									value: expTitle,
									onChange: (e) => setExpTitle(e.target.value),
									className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "grid grid-cols-2 gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "exp-cat",
										className: "text-xs font-semibold text-[#445C53]",
										children: "খাত"
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "relative",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("select", {
											id: "exp-cat",
											value: expCategory,
											onChange: (e) => setExpCategory(e.target.value),
											className: "w-full min-h-[42px] pl-3 pr-8 rounded-xl border border-[#DCE6E1] bg-white text-xs sm:text-sm appearance-none outline-none focus:border-[#0F6B50]",
											children: EXPENSE_CATEGORIES.map((c) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
												value: c,
												children: c
											}, c))
										}), /* @__PURE__ */ import_jsx_runtime.jsx(ChevronDown, { className: "w-4 h-4 text-[#687E76] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" })]
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "exp-amount",
										className: "text-xs font-semibold text-[#445C53]",
										children: "পরিমাণ (৳)"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										id: "exp-amount",
										type: "number",
										min: 1,
										placeholder: "500",
										value: expAmount,
										onChange: (e) => setExpAmount(e.target.value),
										className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm font-mono outline-none focus:border-[#0F6B50]"
									})]
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "grid grid-cols-2 gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "exp-date",
										className: "text-xs font-semibold text-[#445C53]",
										children: "তারিখ"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										id: "exp-date",
										type: "date",
										value: expDateISO,
										onChange: (e) => setExpDateISO(e.target.value),
										className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-xs font-mono outline-none focus:border-[#0F6B50]"
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "exp-method",
										className: "text-xs font-semibold text-[#445C53]",
										children: "মাধ্যম"
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "relative",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("select", {
											id: "exp-method",
											value: expMethod,
											onChange: (e) => setExpMethod(e.target.value),
											className: "w-full min-h-[42px] pl-3 pr-8 rounded-xl border border-[#DCE6E1] bg-white text-xs sm:text-sm appearance-none outline-none focus:border-[#0F6B50]",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
												value: "cash",
												children: "Cash (নগদ)"
											}), /* @__PURE__ */ import_jsx_runtime.jsx("option", {
												value: "mobile_banking",
												children: "Mobile Banking"
											})]
										}), /* @__PURE__ */ import_jsx_runtime.jsx(ChevronDown, { className: "w-4 h-4 text-[#687E76] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" })]
									})]
								})]
							}),
							expMethod === "mobile_banking" && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "grid grid-cols-4 gap-1.5",
								children: [
									"bKash",
									"Nagad",
									"Rocket",
									"Other"
								].map((p) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setExpProvider(p),
									className: `min-h-[34px] rounded-lg text-xs font-semibold border cursor-pointer ${expProvider === p ? "bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]" : "bg-white border-[#DCE6E1] text-[#687E76]"}`,
									children: p
								}, p))
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								type: "text",
								placeholder: "নোট (ঐচ্ছিক)",
								value: expNote,
								onChange: (e) => setExpNote(e.target.value),
								className: "w-full min-h-[40px] px-3 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "submit",
								className: "w-full min-h-[44px] rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold cursor-pointer",
								children: "খরচ সংরক্ষণ করুন"
							})
						]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "lg:col-span-7 bg-white rounded-2xl border border-[#DCE6E1] overflow-hidden",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "px-4 py-3 border-b border-[#EAF2EE]",
							children: /* @__PURE__ */ import_jsx_runtime.jsxs("h3", {
								className: "text-sm font-bold text-[#11221B]",
								children: [
									"খরচের তালিকা (",
									data.expenses.length,
									")"
								]
							})
						}), data.expenses.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "p-6 text-center text-sm text-[#687E76]",
							children: "কোনো খরচ নেই।"
						}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "divide-y divide-[#EAF2EE]",
							children: data.expenses.map((exp) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "px-4 py-3 flex items-center justify-between gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "text-sm font-semibold text-[#11221B] truncate",
										children: exp.title
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
										className: "text-xs text-[#687E76] mt-0.5",
										children: [
											exp.category,
											" · ",
											getShortMethodBn(exp.method, exp.mobileProvider),
											" ·",
											" ",
											exp.dateLabel
										]
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-2 shrink-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-sm font-bold font-mono tabular-nums text-[#B91C1C]",
										children: formatCurrency(exp.amount)
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => setConfirmDeleteExpenseId(exp.id),
										"aria-label": "খরচ মুছুন",
										className: "w-8 h-8 rounded-lg bg-[#FEECEC] text-[#B91C1C] flex items-center justify-center cursor-pointer",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3.5 h-3.5" })
									})]
								})]
							}, exp.id))
						})]
					})]
				})]
			}),
			subTab === "reports" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "space-y-4 print-surface",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "hidden print:flex items-center gap-3 pb-3 border-b border-[#DCE6E1]",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("img", {
							src: data.settings.logoDataUrl || "/hishabi-logo.png",
							alt: "হিসাবি (Hishabi)",
							className: "w-10 h-10 rounded-xl object-contain bg-white"
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
							className: "text-lg font-bold text-[#11221B]",
							children: [data.settings.centerName || "হিসাবি", " — আর্থিক ও একাডেমিক রিপোর্ট"]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
							className: "text-xs text-[#687E76]",
							children: [
								"হিসাবি (Hishabi) · ",
								data.settings.activeMonthLabel,
								data.settings.phone ? ` · ${data.settings.phone}` : ""
							]
						})] })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex flex-wrap items-center justify-between gap-2 no-print",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
							className: "text-base font-bold text-[#11221B]",
							children: "আর্থিক ও একাডেমিক রিপোর্ট"
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => {
										downloadTextFile(exportStudentsCSV(data), `students-${getTodayISO()}.csv`);
										onToast("শিক্ষার্থী তালিকা CSV ডাউনলোড হয়েছে");
									},
									className: "px-3 min-h-[38px] rounded-xl bg-white border border-[#DCE6E1] text-[#445C53] text-xs font-semibold flex items-center gap-1.5 cursor-pointer",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, { className: "w-3.5 h-3.5" }), "শিক্ষার্থী CSV"]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => {
										downloadTextFile(exportLedgerCSV(data), `ledger-${getTodayISO()}.csv`);
										onToast("লেজার CSV ডাউনলোড হয়েছে");
									},
									className: "px-3 min-h-[38px] rounded-xl bg-[#E3F2EC] text-[#0B533E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(FileSpreadsheet, { className: "w-3.5 h-3.5" }), "লেজার CSV"]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => window.print(),
									className: "px-3 min-h-[38px] rounded-xl bg-[#0F6B50] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Printer, { className: "w-3.5 h-3.5" }), "PDF / প্রিন্ট"]
								})
							]
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-3 gap-2.5",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "bg-white rounded-2xl border border-[#DCE6E1] p-3.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[11px] sm:text-xs text-[#687E76]",
									children: "আজকের আয়"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-sm sm:text-lg font-bold font-mono tabular-nums text-[#0F6B50] mt-1",
									children: formatCurrency(summary.dailyIncome)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "bg-white rounded-2xl border border-[#DCE6E1] p-3.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[11px] sm:text-xs text-[#687E76]",
									children: "মাসিক আয়"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-sm sm:text-lg font-bold font-mono tabular-nums text-[#0F6B50] mt-1",
									children: formatCurrency(summary.monthlyIncome)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "bg-white rounded-2xl border border-[#DCE6E1] p-3.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[11px] sm:text-xs text-[#687E76]",
									children: "বার্ষিক আয়"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-sm sm:text-lg font-bold font-mono tabular-nums text-[#11221B] mt-1",
									children: formatCurrency(summary.yearlyIncome)
								})]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-2 lg:grid-cols-4 gap-2.5",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "bg-white rounded-2xl border border-[#DCE6E1] p-3.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs text-[#687E76]",
									children: "বেতন আদায়"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-base font-bold font-mono tabular-nums text-[#0F6B50] mt-1",
									children: formatCurrency(summary.tuitionCollected)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "bg-white rounded-2xl border border-[#DCE6E1] p-3.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs text-[#687E76]",
									children: "অন্যান্য ফি আদায়"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-base font-bold font-mono tabular-nums text-[#B45309] mt-1",
									children: formatCurrency(summary.otherFeeCollected)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "bg-white rounded-2xl border border-[#DCE6E1] p-3.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs text-[#687E76]",
									children: "বেতন বকেয়া"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-base font-bold font-mono tabular-nums text-[#B91C1C] mt-1",
									children: formatCurrency(summary.tuitionDueTotal)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "bg-white rounded-2xl border border-[#DCE6E1] p-3.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs text-[#687E76]",
									children: "অন্যান্য ফি বকেয়া"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-base font-bold font-mono tabular-nums text-[#B45309] mt-1",
									children: formatCurrency(summary.otherFeeDueTotal)
								})]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-1 lg:grid-cols-2 gap-4",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bg-white rounded-2xl border border-[#DCE6E1] p-4 space-y-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
								className: "text-sm font-bold text-[#11221B]",
								children: "ক্লাস ভিত্তিক রিপোর্ট"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "space-y-3",
								children: classSummaries.map((cs) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-1",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center justify-between text-xs gap-2",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
												className: "font-semibold text-[#11221B] truncate",
												children: [
													cs.coachingClass.name,
													" (",
													cs.studentCount,
													" জন · ",
													cs.batchCount,
													" ব্যাচ)"
												]
											}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
												className: "font-mono font-bold text-[#0F6B50] shrink-0",
												children: [cs.collectionRate, "%"]
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "h-2 rounded-full bg-[#EAF2EE] overflow-hidden",
											children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
												className: "h-full bg-[#0F6B50] rounded-full",
												style: { width: `${cs.collectionRate}%` }
											})
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center justify-between text-[11px] font-mono text-[#687E76]",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: ["আদায়: ", formatCurrency(cs.collected)] }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: ["মোট বাকি: ", formatCurrency(cs.totalDue)] })]
										})
									]
								}, cs.coachingClass.id))
							})]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bg-white rounded-2xl border border-[#DCE6E1] p-4 space-y-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
								className: "text-sm font-bold text-[#11221B]",
								children: "ব্যাচ ভিত্তিক রিপোর্ট"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "space-y-3",
								children: batchSummaries.map((bs) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-1",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center justify-between text-xs gap-2",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
												className: "font-semibold text-[#11221B] truncate",
												children: [
													bs.batch.name,
													" (",
													bs.studentCount,
													" জন)"
												]
											}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
												className: "font-mono font-bold text-[#0F6B50] shrink-0",
												children: [bs.collectionRate, "%"]
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "h-2 rounded-full bg-[#EAF2EE] overflow-hidden",
											children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
												className: "h-full bg-[#0F6B50] rounded-full",
												style: { width: `${bs.collectionRate}%` }
											})
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center justify-between text-[11px] font-mono text-[#687E76]",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: ["আদায়: ", formatCurrency(bs.collected)] }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: ["মোট বাকি: ", formatCurrency(bs.totalDue)] })]
										})
									]
								}, bs.batch.id))
							})]
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bg-white rounded-2xl border border-[#DCE6E1] overflow-hidden",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "px-4 py-3 border-b border-[#EAF2EE]",
							children: /* @__PURE__ */ import_jsx_runtime.jsx("h3", {
								className: "text-sm font-bold text-[#11221B]",
								children: "শিক্ষার্থী ভিত্তিক বকেয়া ও লেজার রিপোর্ট"
							})
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ import_jsx_runtime.jsxs("table", {
								className: "w-full text-left text-xs sm:text-sm min-w-[560px]",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("thead", {
									className: "bg-[#F4F7F5] text-[#445C53] text-xs",
									children: /* @__PURE__ */ import_jsx_runtime.jsxs("tr", { children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("th", {
											className: "px-4 py-2.5 font-semibold",
											children: "শিক্ষার্থীর নাম"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("th", {
											className: "px-3 py-2.5 font-semibold",
											children: "ক্লাস ও ব্যাচ"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("th", {
											className: "px-3 py-2.5 font-semibold text-right",
											children: "বেতন বকেয়া"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("th", {
											className: "px-3 py-2.5 font-semibold text-right",
											children: "অন্যান্য ফি বাকি"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("th", {
											className: "px-4 py-2.5 font-semibold text-right",
											children: "মোট পরিশোধযোগ্য"
										})
									] })
								}), /* @__PURE__ */ import_jsx_runtime.jsx("tbody", {
									className: "divide-y divide-[#EAF2EE]",
									children: data.students.map((s) => {
										const ledger = computeStudentLedgerSummary(data, s);
										return /* @__PURE__ */ import_jsx_runtime.jsxs("tr", {
											className: s.active ? "" : "opacity-60",
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsxs("td", {
													className: "px-4 py-2.5 font-semibold text-[#11221B]",
													children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
														type: "button",
														onClick: () => onSelectStudent(s.id),
														className: "hover:text-[#0F6B50] text-left cursor-pointer",
														children: s.name
													}), !s.active && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
														className: "ml-1.5 text-[10px] text-[#687E76]",
														children: "(নিষ্ক্রিয়)"
													})]
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("td", {
													className: "px-3 py-2.5 text-[#687E76]",
													children: [
														s.className,
														" · ",
														getBatchName(data.batches, s.batchId)
													]
												}),
												/* @__PURE__ */ import_jsx_runtime.jsx("td", {
													className: "px-3 py-2.5 text-right font-mono tabular-nums text-[#B91C1C]",
													children: formatCurrency(ledger.totalTuitionDue)
												}),
												/* @__PURE__ */ import_jsx_runtime.jsx("td", {
													className: "px-3 py-2.5 text-right font-mono tabular-nums text-[#B45309]",
													children: formatCurrency(ledger.otherFeesDue)
												}),
												/* @__PURE__ */ import_jsx_runtime.jsx("td", {
													className: "px-4 py-2.5 text-right font-mono font-bold tabular-nums text-[#11221B]",
													children: formatCurrency(ledger.totalDueAll)
												})
											]
										}, s.id);
									})
								})]
							})
						})]
					})
				]
			}),
			confirmReverseId && /* @__PURE__ */ import_jsx_runtime.jsx(ConfirmDialog, {
				title: "পেমেন্ট বাতিল করবেন?",
				description: "এই পেমেন্ট বাতিল করলে শিক্ষার্থীর সংশ্লিষ্ট খাতের (বেতন বা অন্যান্য ফি) বকেয়া আগের অবস্থায় ফিরে যাবে।",
				confirmLabel: "হ্যাঁ, বাতিল করুন",
				onConfirm: () => {
					onReversePayment(confirmReverseId);
					setConfirmReverseId(null);
				},
				onCancel: () => setConfirmReverseId(null)
			}),
			confirmDeleteOtherFee && /* @__PURE__ */ import_jsx_runtime.jsx(ConfirmDialog, {
				title: `"${confirmDeleteOtherFee.title}" মুছবেন?`,
				description: "এই অন্যান্য ফি আইটেমটি তালিকা থেকে মুছে ফেলা হবে।",
				confirmLabel: "মুছে ফেলুন",
				onConfirm: () => {
					onDeleteOtherFee(confirmDeleteOtherFee.id);
					setConfirmDeleteOtherFee(null);
				},
				onCancel: () => setConfirmDeleteOtherFee(null)
			}),
			confirmDeleteExpenseId && /* @__PURE__ */ import_jsx_runtime.jsx(ConfirmDialog, {
				title: "খরচের এন্ট্রি মুছবেন?",
				description: "এই খরচের হিসাব স্থায়ীভাবে মুছে ফেলা হবে।",
				confirmLabel: "মুছে ফেলুন",
				onConfirm: () => {
					onDeleteExpense(confirmDeleteExpenseId);
					setConfirmDeleteExpenseId(null);
				},
				onCancel: () => setConfirmDeleteExpenseId(null)
			})
		]
	});
}
// src/components/views/BatchesView.tsx
function BatchesView({ data, classSummaries, batchSummaries, onSaveClass, onDeleteClass, onSaveBatch, onDeleteBatch, onSaveAttendance, onSelectStudent }) {
	const [subTab, setSubTab] = import_react.useState("batches");
	const [classFormOpen, setClassFormOpen] = import_react.useState(false);
	const [editingClass, setEditingClass] = import_react.useState(null);
	const [clsName, setClsName] = import_react.useState("");
	const [clsDesc, setClsDesc] = import_react.useState("");
	const [clsError, setClsError] = import_react.useState(null);
	const [confirmDeleteClass, setConfirmDeleteClass] = import_react.useState(null);
	const [formOpen, setFormOpen] = import_react.useState(false);
	const [editingBatch, setEditingBatch] = import_react.useState(null);
	const [confirmDeleteBatch, setConfirmDeleteBatch] = import_react.useState(null);
	const [attendanceBatchId, setAttendanceBatchId] = import_react.useState(null);
	const [attendanceDate, setAttendanceDate] = import_react.useState(getTodayISO());
	const [presentMap, setPresentMap] = import_react.useState({});
	const [name, setName] = import_react.useState("");
	const [subject, setSubject] = import_react.useState("");
	const [classId, setClassId] = import_react.useState(data.classes[0]?.id || "");
	const [schedule, setSchedule] = import_react.useState("");
	const [time, setTime] = import_react.useState("");
	const [room, setRoom] = import_react.useState("");
	const [monthlyFee, setMonthlyFee] = import_react.useState("1500");
	const [formError, setFormError] = import_react.useState(null);
	const openCreateClass = () => {
		setEditingClass(null);
		setClsName("");
		setClsDesc("");
		setClsError(null);
		setClassFormOpen(true);
	};
	const openEditClass = (cls) => {
		setEditingClass(cls);
		setClsName(cls.name);
		setClsDesc(cls.description || "");
		setClsError(null);
		setClassFormOpen(true);
	};
	const handleClassSubmit = (e) => {
		e.preventDefault();
		if (!clsName.trim()) {
			setClsError("ক্লাসের নাম লিখুন।");
			return;
		}
		onSaveClass({
			name: clsName.trim(),
			description: clsDesc.trim() || void 0
		}, editingClass?.id);
		setClassFormOpen(false);
	};
	const openCreateForm = () => {
		setEditingBatch(null);
		setName("");
		setSubject("");
		setClassId(data.classes[0]?.id || "");
		setSchedule("শনি · সোম · বুধ");
		setTime("সকাল ৮:০০");
		setRoom("রুম ১০১");
		setMonthlyFee("1500");
		setFormError(null);
		setFormOpen(true);
	};
	const openEditForm = (b) => {
		setEditingBatch(b);
		setName(b.name);
		setSubject(b.subject);
		setClassId(b.classId);
		setSchedule(b.schedule);
		setTime(b.time);
		setRoom(b.room);
		setMonthlyFee(String(b.monthlyFee));
		setFormError(null);
		setFormOpen(true);
	};
	const handleBatchSubmit = (e) => {
		e.preventDefault();
		if (!name.trim()) {
			setFormError("ব্যাচের নাম লিখুন।");
			return;
		}
		const fee = Number(monthlyFee);
		if (!Number.isFinite(fee) || fee <= 0) {
			setFormError("সঠিক মাসিক বেতন দিন।");
			return;
		}
		const selectedClass = data.classes.find((c) => c.id === classId) || data.classes[0];
		if (!selectedClass) {
			setFormError("আগে অন্তত একটি ক্লাস তৈরি করুন।");
			return;
		}
		onSaveBatch({
			classId: selectedClass.id,
			className: selectedClass.name,
			name: name.trim(),
			subject: subject.trim() || "সাধারণ বিষয়",
			schedule: schedule.trim() || "প্রতিদিন",
			time: time.trim() || "বিকাল ৪:০০",
			room: room.trim() || "রুম ১",
			monthlyFee: Math.round(fee)
		}, editingBatch?.id);
		setFormOpen(false);
	};
	const openAttendanceSheet = (batchId, date = attendanceDate) => {
		setAttendanceBatchId(batchId);
		setAttendanceDate(date);
		const members = data.students.filter((s) => s.active && s.batchId === batchId);
		const existing = data.attendance.find((a) => a.batchId === batchId && a.dateISO === date);
		const map = {};
		for (const m of members) map[m.id] = existing ? existing.presentStudentIds.includes(m.id) : true;
		setPresentMap(map);
	};
	const attendanceMembers = import_react.useMemo(() => {
		if (!attendanceBatchId) return [];
		return data.students.filter((s) => s.active && s.batchId === attendanceBatchId);
	}, [attendanceBatchId, data.students]);
	const handleConfirmAttendance = () => {
		if (!attendanceBatchId) return;
		const presentIds = [];
		const absentIds = [];
		for (const m of attendanceMembers) if (presentMap[m.id]) presentIds.push(m.id);
		else absentIds.push(m.id);
		onSaveAttendance(attendanceBatchId, attendanceDate, presentIds, absentIds);
		setAttendanceBatchId(null);
	};
	const activeAttendanceBatch = data.batches.find((b) => b.id === attendanceBatchId);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
					className: "text-xl font-bold text-[#11221B]",
					children: "ক্লাস, ব্যাচ ও হাজিরা"
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
					className: "text-xs text-[#687E76] mt-0.5",
					children: [
						data.classes.length,
						"টি ক্লাস · ",
						data.batches.length,
						"টি ব্যাচ"
					]
				})] }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-2 gap-1 p-1 bg-white rounded-xl border border-[#DCE6E1]",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => setSubTab("batches"),
							className: `px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${subTab === "batches" ? "bg-[#0F6B50] text-white" : "text-[#445C53] hover:bg-[#EAF2EE]"}`,
							children: "ব্যাচ সমূহ"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => setSubTab("classes"),
							className: `px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${subTab === "classes" ? "bg-[#0F6B50] text-white" : "text-[#445C53] hover:bg-[#EAF2EE]"}`,
							children: "ক্লাস সমূহ"
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: subTab === "classes" ? openCreateClass : openCreateForm,
						className: "min-h-[42px] px-3.5 rounded-xl bg-[#0F6B50] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 hover:bg-[#0B533E] cursor-pointer whitespace-nowrap",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Plus, { className: "w-4 h-4" }), subTab === "classes" ? "নতুন ক্লাস" : "নতুন ব্যাচ"]
					})]
				})]
			}),
			subTab === "batches" && (batchSummaries.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "bg-white rounded-2xl border border-[#DCE6E1] p-8 text-center space-y-2",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "text-base font-bold text-[#11221B]",
					children: "এখনো কোনো ব্যাচ তৈরি করা হয়নি"
				}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "text-xs text-[#687E76]",
					children: "\"নতুন ব্যাচ\" বাটনে ক্লিক করে প্রথম ব্যাচ যোগ করুন।"
				})]
			}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-3.5",
				children: batchSummaries.map(({ batch, studentCount, collected, totalDue, collectionRate }) => /* @__PURE__ */ import_jsx_runtime.jsxs("article", {
					className: "p-4 rounded-2xl bg-white border border-[#DCE6E1] flex flex-col gap-3",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "min-w-0",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
										className: "text-base font-bold text-[#11221B] truncate",
										children: batch.name
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
										className: "text-xs text-[#445C53] mt-0.5",
										children: [
											batch.className,
											" · ",
											batch.subject
										]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
										className: "text-xs text-[#687E76] mt-0.5",
										children: [
											batch.schedule,
											" · ",
											batch.time,
											" · ",
											batch.room
										]
									})
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-1 shrink-0",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => openEditForm(batch),
									"aria-label": `${batch.name} সম্পাদনা`,
									className: "w-8 h-8 rounded-lg text-[#445C53] hover:bg-[#EAF2EE] flex items-center justify-center cursor-pointer",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(PenLine, { className: "w-4 h-4" })
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setConfirmDeleteBatch(batch),
									"aria-label": `${batch.name} মুছুন`,
									className: "w-8 h-8 rounded-lg text-[#687E76] hover:bg-[#FEECEC] hover:text-[#B91C1C] flex items-center justify-center cursor-pointer",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-4 h-4" })
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-3 gap-2 pt-2 border-t border-[#EAF2EE] text-xs",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#687E76]",
									children: "শিক্ষার্থী"
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
									className: "font-bold font-mono text-[#11221B] flex items-center gap-1 mt-0.5",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx(Users, { className: "w-3.5 h-3.5 text-[#0F6B50]" }),
										studentCount,
										" জন"
									]
								})] }),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#687E76]",
									children: "আদায়"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "font-bold font-mono text-[#0F6B50] mt-0.5",
									children: formatCurrency(collected)
								})] }),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#687E76]",
									children: "মোট বকেয়া"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "font-bold font-mono text-[#B91C1C] mt-0.5",
									children: formatCurrency(totalDue)
								})] })
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex justify-between text-[11px] text-[#687E76]",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
									"বেতন: ",
									formatCurrency(batch.monthlyFee),
									"/মাস"
								] }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "font-mono font-semibold text-[#0F6B50]",
									children: [collectionRate, "%"]
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "w-full h-1.5 bg-[#EAF2EE] rounded-full overflow-hidden",
								children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "h-full bg-[#0F6B50] rounded-full",
									style: { width: `${collectionRate}%` }
								})
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => openAttendanceSheet(batch.id),
							disabled: studentCount === 0,
							className: "w-full min-h-[42px] rounded-xl bg-[#E3F2EC] text-[#0B533E] hover:bg-[#D5EBE2] disabled:opacity-50 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(UserCheck, { className: "w-4 h-4" }), "আজকের হাজিরা নিন"]
						})
					]
				}, batch.id))
			})),
			subTab === "classes" && (classSummaries.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "bg-white rounded-2xl border border-[#DCE6E1] p-8 text-center space-y-2",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "text-base font-bold text-[#11221B]",
					children: "এখনো কোনো ক্লাস তৈরি করা হয়নি"
				}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "text-xs text-[#687E76]",
					children: "\"নতুন ক্লাস\" বাটনে ক্লিক করে আপনার প্রথম ক্লাস যোগ করুন।"
				})]
			}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-3.5",
				children: classSummaries.map(({ coachingClass, batchCount, studentCount, tuitionDue, otherFeeDue, collectionRate }) => /* @__PURE__ */ import_jsx_runtime.jsxs("article", {
					className: "p-4 rounded-2xl bg-white border border-[#DCE6E1] space-y-3",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-start gap-3 min-w-0",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "w-10 h-10 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(Layers, { className: "w-5 h-5" })
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
										className: "text-base font-bold text-[#11221B] truncate",
										children: coachingClass.name
									}), coachingClass.description && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "text-xs text-[#687E76] mt-0.5",
										children: coachingClass.description
									})]
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-1 shrink-0",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => openEditClass(coachingClass),
									"aria-label": `${coachingClass.name} সম্পাদনা`,
									className: "w-8 h-8 rounded-lg text-[#445C53] hover:bg-[#EAF2EE] flex items-center justify-center cursor-pointer",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(PenLine, { className: "w-4 h-4" })
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setConfirmDeleteClass(coachingClass),
									"aria-label": `${coachingClass.name} মুছুন`,
									className: "w-8 h-8 rounded-lg text-[#687E76] hover:bg-[#FEECEC] hover:text-[#B91C1C] flex items-center justify-center cursor-pointer",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-4 h-4" })
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-3 gap-2 pt-2 border-t border-[#EAF2EE] text-xs",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#687E76]",
									children: "ব্যাচ / শিক্ষার্থী"
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
									className: "font-bold font-mono text-[#11221B] mt-0.5",
									children: [
										batchCount,
										" ব্যাচ · ",
										studentCount,
										" জন"
									]
								})] }),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#687E76]",
									children: "বেতন বকেয়া"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "font-bold font-mono text-[#B91C1C] mt-0.5",
									children: formatCurrency(tuitionDue)
								})] }),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#687E76]",
									children: "অন্যান্য ফি বাকি"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "font-bold font-mono text-[#B45309] mt-0.5",
									children: formatCurrency(otherFeeDue)
								})] })
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "w-full h-1.5 bg-[#EAF2EE] rounded-full overflow-hidden",
							children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "h-full bg-[#0F6B50] rounded-full",
								style: { width: `${collectionRate}%` }
							})
						})
					]
				}, coachingClass.id))
			})),
			classFormOpen && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					onSubmit: handleClassSubmit,
					className: "w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
								className: "text-base font-bold text-[#11221B]",
								children: editingClass ? "ক্লাস সম্পাদনা" : "নতুন ক্লাস তৈরি"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => setClassFormOpen(false),
								"aria-label": "বন্ধ করুন",
								className: "w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "p-5 space-y-3",
							children: [
								clsError && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									role: "alert",
									className: "px-3 py-2 rounded-xl bg-[#FEECEC] text-[#B91C1C] text-xs font-semibold",
									children: clsError
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "cls-name",
										className: "text-xs font-semibold text-[#445C53]",
										children: "ক্লাসের নাম *"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										id: "cls-name",
										type: "text",
										value: clsName,
										onChange: (e) => setClsName(e.target.value),
										placeholder: "যেমন: অষ্টম শ্রেণি বা SSC ২০২৭",
										className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "cls-desc",
										className: "text-xs font-semibold text-[#445C53]",
										children: "বিবরণ (ঐচ্ছিক)"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										id: "cls-desc",
										type: "text",
										value: clsDesc,
										onChange: (e) => setClsDesc(e.target.value),
										placeholder: "যেমন: বিজ্ঞান ও গণিত স্পেশাল",
										className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
									})]
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "p-4 border-t border-[#EAF2EE] grid grid-cols-2 gap-2.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => setClassFormOpen(false),
								className: "min-h-[44px] rounded-xl text-sm font-semibold bg-[#EAF2EE] text-[#11221B] cursor-pointer",
								children: "বাতিল"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "submit",
								className: "min-h-[44px] rounded-xl text-sm font-bold bg-[#0F6B50] text-white cursor-pointer",
								children: "সংরক্ষণ করুন"
							})]
						})
					]
				})
			}),
			formOpen && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
					onSubmit: handleBatchSubmit,
					className: "w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
								className: "text-base font-bold text-[#11221B]",
								children: editingBatch ? "ব্যাচ সম্পাদনা" : "নতুন ব্যাচ তৈরি"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => setFormOpen(false),
								"aria-label": "বন্ধ করুন",
								className: "w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "p-5 space-y-3",
							children: [
								formError && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									role: "alert",
									className: "px-3 py-2 rounded-xl bg-[#FEECEC] text-[#B91C1C] text-xs font-semibold",
									children: formError
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "batch-cls",
										className: "text-xs font-semibold text-[#445C53]",
										children: "ক্লাস নির্বাচন *"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("select", {
										id: "batch-cls",
										value: classId,
										onChange: (e) => setClassId(e.target.value),
										className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm bg-white outline-none focus:border-[#0F6B50]",
										children: data.classes.map((c) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
											value: c.id,
											children: c.name
										}, c.id))
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "batch-name",
										className: "text-xs font-semibold text-[#445C53]",
										children: "ব্যাচের নাম *"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										id: "batch-name",
										type: "text",
										value: name,
										onChange: (e) => setName(e.target.value),
										placeholder: "যেমন: সকাল ব্যাচ (A)",
										className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "space-y-1",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											htmlFor: "batch-subj",
											className: "text-xs font-semibold text-[#445C53]",
											children: "বিষয়"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
											id: "batch-subj",
											type: "text",
											value: subject,
											onChange: (e) => setSubject(e.target.value),
											placeholder: "গণিত ও বিজ্ঞান",
											className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "space-y-1",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											htmlFor: "batch-fee",
											className: "text-xs font-semibold text-[#445C53]",
											children: "মাসিক ফি (৳) *"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
											id: "batch-fee",
											type: "number",
											inputMode: "numeric",
											value: monthlyFee,
											onChange: (e) => setMonthlyFee(e.target.value),
											className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm font-mono font-semibold outline-none focus:border-[#0F6B50]"
										})]
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "space-y-1",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											htmlFor: "batch-sched",
											className: "text-xs font-semibold text-[#445C53]",
											children: "বার"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
											id: "batch-sched",
											type: "text",
											value: schedule,
											onChange: (e) => setSchedule(e.target.value),
											placeholder: "শনি · সোম · বুধ",
											className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "space-y-1",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											htmlFor: "batch-time",
											className: "text-xs font-semibold text-[#445C53]",
											children: "সময়"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
											id: "batch-time",
											type: "text",
											value: time,
											onChange: (e) => setTime(e.target.value),
											placeholder: "সকাল ৭:৩০",
											className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
										})]
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "batch-room",
										className: "text-xs font-semibold text-[#445C53]",
										children: "রুম"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										id: "batch-room",
										type: "text",
										value: room,
										onChange: (e) => setRoom(e.target.value),
										placeholder: "রুম ১০১",
										className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
									})]
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "p-4 border-t border-[#EAF2EE] grid grid-cols-2 gap-2.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => setFormOpen(false),
								className: "min-h-[44px] rounded-xl text-sm font-semibold bg-[#EAF2EE] text-[#11221B] cursor-pointer",
								children: "বাতিল"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "submit",
								className: "min-h-[44px] rounded-xl text-sm font-bold bg-[#0F6B50] text-white cursor-pointer",
								children: "সংরক্ষণ করুন"
							})]
						})
					]
				})
			}),
			activeAttendanceBatch && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "w-full sm:max-w-md max-h-[85dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between shrink-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
								className: "text-base font-bold text-[#11221B]",
								children: ["হাজিরা: ", activeAttendanceBatch.name]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#687E76]",
								children: "উপস্থিত বা অনুপস্থিত ট্যাপ করে সংরক্ষণ করুন"
							})] }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => setAttendanceBatchId(null),
								"aria-label": "বন্ধ করুন",
								className: "w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "px-5 py-3 border-b border-[#EAF2EE] flex items-center justify-between gap-3 shrink-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
								htmlFor: "att-date",
								className: "text-xs font-semibold text-[#445C53]",
								children: "তারিখ:"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								id: "att-date",
								type: "date",
								value: attendanceDate,
								onChange: (e) => openAttendanceSheet(activeAttendanceBatch.id, e.target.value),
								className: "px-3 py-1.5 rounded-lg border border-[#DCE6E1] text-xs font-mono outline-none focus:border-[#0F6B50]"
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "flex-1 overflow-y-auto divide-y divide-[#EAF2EE]",
							children: attendanceMembers.map((st) => {
								const isPresent = Boolean(presentMap[st.id]);
								return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "px-5 py-3 flex items-center justify-between gap-3",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => {
											setAttendanceBatchId(null);
											onSelectStudent(st.id);
										},
										className: "text-left min-w-0 cursor-pointer",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-sm font-bold text-[#11221B] truncate",
											children: st.name
										}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-xs text-[#687E76]",
											children: st.className
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => setPresentMap((prev) => ({
											...prev,
											[st.id]: !isPresent
										})),
										className: `min-h-[38px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${isPresent ? "bg-[#E3F2EC] text-[#0B533E]" : "bg-[#FEECEC] text-[#B91C1C]"}`,
										children: isPresent ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Check, { className: "w-3.5 h-3.5" }), "উপস্থিত"] }) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-3.5 h-3.5" }), "অনুপস্থিত"] })
									})]
								}, st.id);
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "p-4 border-t border-[#EAF2EE] grid grid-cols-2 gap-2.5 shrink-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => setAttendanceBatchId(null),
								className: "min-h-[44px] rounded-xl text-sm font-semibold bg-[#EAF2EE] text-[#11221B] cursor-pointer",
								children: "বাতিল"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: handleConfirmAttendance,
								className: "min-h-[44px] rounded-xl text-sm font-bold bg-[#0F6B50] text-white cursor-pointer",
								children: "হাজিরা সংরক্ষণ"
							})]
						})
					]
				})
			}),
			confirmDeleteBatch && /* @__PURE__ */ import_jsx_runtime.jsx(ConfirmDialog, {
				title: "ব্যাচ মুছে ফেলবেন?",
				description: `"${confirmDeleteBatch.name}" ব্যাচটি মুছে ফেললে এটি তালিকা থেকে সরে যাবে।`,
				confirmLabel: "মুছে ফেলুন",
				onConfirm: () => {
					onDeleteBatch(confirmDeleteBatch.id);
					setConfirmDeleteBatch(null);
				},
				onCancel: () => setConfirmDeleteBatch(null)
			}),
			confirmDeleteClass && /* @__PURE__ */ import_jsx_runtime.jsx(ConfirmDialog, {
				title: "ক্লাস মুছে ফেলবেন?",
				description: `"${confirmDeleteClass.name}" ক্লাসটি মুছে ফেলবেন? এর অধীনে থাকা ব্যাচগুলো অক্ষত থাকবে।`,
				confirmLabel: "মুছে ফেলুন",
				onConfirm: () => {
					onDeleteClass(confirmDeleteClass.id);
					setConfirmDeleteClass(null);
				},
				onCancel: () => setConfirmDeleteClass(null)
			})
		]
	});
}
// src/components/views/DashboardView.tsx
function DashboardView({ data, summary, batchSummaries, onCollectFee, onAddStudent, onAddExpense, onViewDueList, onViewBatches, onSelectStudent, onOpenReceipt }) {
	const dueStudents = data.students.filter((s) => s.active && getStudentDue(s, data.otherFeeItems) > 0).sort((a, b) => getStudentDue(b, data.otherFeeItems) - getStudentDue(a, data.otherFeeItems)).slice(0, 5);
	const recentPayments = data.payments.slice(0, 4);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "grid grid-cols-2 lg:grid-cols-4 gap-3",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "p-4 rounded-2xl bg-[#0F6B50] text-white",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
								className: "text-xs opacity-85",
								children: [
									"মোট আদায় (",
									data.settings.activeMonthLabel,
									")"
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-2xl font-bold font-mono tabular-nums mt-1",
								children: formatCurrency(summary.totalCollected)
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "w-full h-1.5 rounded-full bg-white/20 mt-2.5 overflow-hidden",
								children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "h-full rounded-full bg-white transition-all",
									style: { width: `${summary.collectionRate}%` }
								})
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
								className: "text-[11px] opacity-85 mt-1.5 truncate",
								children: [
									"বেতন ",
									formatCurrency(summary.tuitionCollected),
									" · অন্যান্য",
									" ",
									formatCurrency(summary.otherFeeCollected)
								]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onViewDueList,
						className: "p-4 rounded-2xl bg-white border border-[#DCE6E1] text-left hover:bg-[#FAFDFB] transition-colors cursor-pointer",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#687E76]",
								children: "মোট বকেয়া"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-2xl font-bold font-mono tabular-nums text-[#B91C1C] mt-1",
								children: formatCurrency(summary.totalDue)
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
								className: "text-[11px] text-[#445C53] mt-2 truncate",
								children: [
									"বেতন ",
									formatCurrency(summary.tuitionDueTotal),
									" · ফি",
									" ",
									formatCurrency(summary.otherFeeDueTotal)
								]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "p-4 rounded-2xl bg-white border border-[#DCE6E1] flex items-center gap-2.5 sm:gap-3",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(Users, { className: "w-4.5 h-4.5 sm:w-5 sm:h-5" })
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "min-w-0",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs text-[#687E76] truncate",
									children: "সক্রিয় শিক্ষার্থী"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
									className: "text-lg sm:text-xl font-bold font-mono tabular-nums text-[#11221B]",
									children: [summary.totalStudents, " জন"]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
									className: "text-[11px] text-[#0F6B50] font-medium truncate",
									children: [
										summary.totalClasses,
										" ক্লাস · ",
										summary.activeBatches,
										" ব্যাচ"
									]
								})
							]
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "p-4 rounded-2xl bg-white border border-[#DCE6E1] flex items-center gap-2.5 sm:gap-3",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#EAF2EE] text-[#445C53] flex items-center justify-center shrink-0",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(Wallet, { className: "w-4.5 h-4.5 sm:w-5 sm:h-5" })
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "min-w-0",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs text-[#687E76] truncate",
									children: "নিট ক্যাশ ব্যালেন্স"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-lg sm:text-xl font-bold font-mono tabular-nums text-[#11221B]",
									children: formatCurrency(summary.netBalance)
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
									className: "text-[11px] text-[#687E76] truncate",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
											className: "hidden sm:inline",
											children: [
												"আজ ",
												formatCurrency(summary.dailyIncome),
												" · "
											]
										}),
										"খরচ ",
										formatCurrency(summary.totalExpense)
									]
								})
							]
						})]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "grid grid-cols-2 sm:grid-cols-4 gap-2.5",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onCollectFee,
						className: "min-h-[46px] px-3 rounded-xl bg-[#E3F2EC] text-[#0B533E] hover:bg-[#D5EBE2] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(CreditCard, { className: "w-4 h-4 shrink-0" }), "পেমেন্ট গ্রহণ"]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onAddStudent,
						className: "min-h-[46px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-[#11221B] hover:bg-[#EAF2EE] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(UserPlus, { className: "w-4 h-4 shrink-0" }), "নতুন শিক্ষার্থী"]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onAddExpense,
						className: "min-h-[46px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-[#11221B] hover:bg-[#EAF2EE] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Plus, { className: "w-4 h-4 shrink-0" }), "খরচ এন্ট্রি"]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: onViewBatches,
						className: "min-h-[46px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-[#11221B] hover:bg-[#EAF2EE] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, { className: "w-4 h-4 shrink-0" }), "হাজিরা নিন"]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-5 items-start",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
					className: "lg:col-span-7 space-y-2.5",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center justify-between px-0.5",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
							className: "text-base font-bold text-[#11221B]",
							children: "বকেয়া শিক্ষার্থী"
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: onViewDueList,
							className: "text-xs font-semibold text-[#0F6B50] hover:underline flex items-center gap-0.5 cursor-pointer",
							children: ["সব দেখুন", /* @__PURE__ */ import_jsx_runtime.jsx(ArrowUpRight, { className: "w-3.5 h-3.5" })]
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "bg-white rounded-2xl border border-[#DCE6E1] divide-y divide-[#EAF2EE] overflow-hidden",
						children: data.students.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "p-6 text-center space-y-2",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-sm font-semibold text-[#11221B]",
								children: "এখনো কোনো শিক্ষার্থী যোগ করা হয়নি"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#687E76]",
								children: "শুরু করতে প্রথমে ক্লাস ও ব্যাচ তৈরি করে শিক্ষার্থী ভর্তি করুন।"
							})]
						}) : dueStudents.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "p-6 text-center text-sm text-[#0F6B50] font-medium",
							children: "অভিনন্দন! এই মাসে কোনো শিক্ষার্থীর বকেয়া নেই।"
						}) : dueStudents.map((st) => {
							const due = getStudentDue(st, data.otherFeeItems);
							const status = getStudentStatus(st, data.otherFeeItems);
							return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: () => onSelectStudent(st.id),
								className: "w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F8FBFA] transition-colors cursor-pointer",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-3 min-w-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "w-11 h-11 rounded-full flex items-center justify-center text-[13px] font-bold leading-none whitespace-nowrap shrink-0",
										style: {
											backgroundColor: `${st.avatarTone}1A`,
											color: st.avatarTone
										},
										children: st.initials
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-sm font-bold text-[#11221B] truncate",
											children: st.name
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
											className: "text-xs text-[#687E76] truncate",
											children: [
												st.className,
												" · ",
												getBatchName(data.batches, st.batchId)
											]
										})]
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "text-right shrink-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: `text-sm font-bold font-mono tabular-nums ${status === "partial" ? "text-[#B45309]" : "text-[#B91C1C]"}`,
										children: formatCurrency(due)
									}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "text-[11px] text-[#687E76]",
										children: status === "partial" ? "আংশিক বাকি" : "বকেয়া"
									})]
								})]
							}, st.id);
						})
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
					className: "lg:col-span-5 space-y-2.5",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center justify-between px-0.5",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
							className: "text-base font-bold text-[#11221B]",
							children: "সক্রিয় ব্যাচ"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: onViewBatches,
							className: "text-xs font-semibold text-[#0F6B50] hover:underline cursor-pointer",
							children: "পরিচালনা"
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "space-y-2",
						children: batchSummaries.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "p-6 rounded-2xl bg-white border border-[#DCE6E1] text-center space-y-1.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-sm font-semibold text-[#11221B]",
								children: "এখনো কোনো ব্যাচ নেই"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#687E76]",
								children: "\"পরিচালনা\" বাটনে ক্লিক করে নতুন ক্লাস ও ব্যাচ তৈরি করুন।"
							})]
						}) : batchSummaries.slice(0, 3).map((item) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: onViewBatches,
							className: "w-full p-3.5 rounded-2xl bg-white border border-[#DCE6E1] text-left hover:bg-[#F8FBFA] transition-colors cursor-pointer",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "text-sm font-bold text-[#11221B] truncate",
										children: item.batch.name
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "text-xs font-bold font-mono text-[#0F6B50] shrink-0",
										children: [item.studentCount, " জন"]
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
									className: "text-xs text-[#687E76] mt-0.5 truncate",
									children: [
										item.batch.className,
										" · ",
										item.batch.schedule,
										" · ",
										item.batch.time
									]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "w-full h-1.5 bg-[#EAF2EE] rounded-full mt-2 overflow-hidden",
									children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "h-full bg-[#0F6B50] rounded-full transition-all",
										style: { width: `${item.collectionRate}%` }
									})
								})
							]
						}, item.batch.id))
					})]
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
				className: "space-y-2.5",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
					className: "text-base font-bold text-[#11221B] px-0.5",
					children: "সাম্প্রতিক পেমেন্ট"
				}), recentPayments.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "bg-white rounded-2xl border border-[#DCE6E1] p-5 text-center text-xs text-[#687E76]",
					children: "এখনো কোনো পেমেন্ট এন্ট্রি নেই।"
				}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "grid grid-cols-1 md:grid-cols-2 gap-2.5",
					children: recentPayments.map((pay) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => onOpenReceipt(pay.id),
						className: "w-full px-4 py-3 rounded-2xl bg-white border border-[#DCE6E1] flex items-center justify-between gap-3 text-left hover:border-[#0F6B50]/40 hover:bg-[#F8FBFA] transition-colors cursor-pointer",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center gap-3 min-w-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "w-9 h-9 rounded-xl bg-[#EAF2EE] text-[#445C53] flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(Receipt, { className: "w-4 h-4" })
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-sm font-bold text-[#11221B] truncate",
									children: pay.studentNameSnapshot
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
									className: "text-xs text-[#687E76] truncate",
									children: [
										pay.categoryLabel,
										" · ",
										getShortMethodBn(pay.method, pay.mobileProvider),
										" ·",
										" ",
										pay.dateLabel
									]
								})]
							})]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "text-sm font-bold font-mono tabular-nums text-[#0F6B50] shrink-0",
							children: ["+", formatCurrency(pay.amount)]
						})]
					}, pay.id))
				})]
			})
		]
	});
}
// src/components/views/MoreView.tsx
var SMS_CHIPS = [
	{
		token: "{guardianName}",
		label: "অভিভাবক"
	},
	{
		token: "{studentName}",
		label: "শিক্ষার্থী"
	},
	{
		token: "{className}",
		label: "ক্লাস"
	},
	{
		token: "{batchName}",
		label: "ব্যাচ"
	},
	{
		token: "{centerName}",
		label: "সেন্টার"
	},
	{
		token: "{month}",
		label: "মাস"
	},
	{
		token: "{previousDue}",
		label: "পূর্বের বকেয়া"
	},
	{
		token: "{currentTuitionDue}",
		label: "চলতি বেতন"
	},
	{
		token: "{otherFeeDue}",
		label: "অন্যান্য ফি"
	},
	{
		token: "{totalDue}",
		label: "মোট পরিশোধযোগ্য"
	},
	{
		token: "{phone}",
		label: "মোবাইল"
	}
];
async function compressLogoFile(file) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onerror = () => reject(/* @__PURE__ */ new Error("ফাইল পড়া যায়নি"));
		reader.onload = () => {
			const img = new Image();
			img.onerror = () => reject(/* @__PURE__ */ new Error("ছবিটি সঠিক নয়"));
			img.onload = () => {
				const scale = Math.min(1, 160 / Math.max(img.width, img.height));
				const w = Math.max(1, Math.round(img.width * scale));
				const h = Math.max(1, Math.round(img.height * scale));
				const canvas = document.createElement("canvas");
				canvas.width = w;
				canvas.height = h;
				const ctx = canvas.getContext("2d");
				if (!ctx) {
					reject(/* @__PURE__ */ new Error("ক্যানভাস প্রস্তুত হয়নি"));
					return;
				}
				ctx.drawImage(img, 0, 0, w, h);
				resolve(canvas.toDataURL("image/png", .9));
			};
			img.src = String(reader.result);
		};
		reader.readAsDataURL(file);
	});
}
function MoreView({ data, notificationCount, onOpenNotifications, onUpdateSettings, onRolloverMonth, onRestoreBackup, onMarkBackupDone, onToast }) {
	const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
	const [form, setForm] = import_react.useState(data.settings);
	const [nextMonth, setNextMonth] = import_react.useState(MONTH_OPTIONS.find((m) => m !== data.settings.activeMonthLabel) || MONTH_OPTIONS[0]);
	const [confirmRollover, setConfirmRollover] = import_react.useState(false);
	const [pendingRestore, setPendingRestore] = import_react.useState(null);
	const [backupError, setBackupError] = import_react.useState(null);
	const logoInputRef = import_react.useRef(null);
	const backupInputRef = import_react.useRef(null);
	const handleSaveSettings = (e) => {
		e.preventDefault();
		onUpdateSettings({
			...form,
			centerName: form.centerName.trim() || "হিসাবি",
			directorName: form.directorName.trim(),
			phone: form.phone.trim(),
			address: form.address.trim(),
			receiptNote: form.receiptNote.trim(),
			smsTemplate: form.smsTemplate.trim() || "আসসালামু আলাইকুম {guardianName}। {centerName} থেকে জানানো যাচ্ছে যে, {studentName} ({className}, {batchName})-এর {month} পর্যন্ত পূর্বের বকেয়া {previousDue}, চলতি মাসের বেতন বাকি {currentTuitionDue}, অন্যান্য ফি বাকি {otherFeeDue} এবং মোট পরিশোধযোগ্য {totalDue}। অনুগ্রহ করে সুবিধাজনক সময়ে পরিশোধ করবেন। যোগাযোগ: {phone}"
		});
		onToast("সেটিংস সংরক্ষিত হয়েছে");
	};
	const handleLogoUpload = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		try {
			const dataUrl = await compressLogoFile(file);
			const updated = {
				...form,
				logoDataUrl: dataUrl
			};
			setForm(updated);
			onUpdateSettings(updated);
			onToast("লোগো আপলোড ও সংরক্ষিত হয়েছে");
		} catch {
			onToast("লোগো আপলোড করা যায়নি");
		}
	};
	const handleRemoveLogo = () => {
		const updated = {
			...form,
			logoDataUrl: void 0
		};
		setForm(updated);
		onUpdateSettings(updated);
		onToast("লোগো মুছে ফেলা হয়েছে");
	};
	const handleDownloadBackup = () => {
		const json = serializeBackup(data);
		const blob = new Blob([json], { type: "application/json;charset=utf-8" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `hishabi-backup-${getTodayISO()}.json`;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		URL.revokeObjectURL(url);
		onMarkBackupDone();
		onToast("সম্পূর্ণ JSON ব্যাকআপ ডাউনলোড হয়েছে");
	};
	const handleSelectRestoreFile = (e) => {
		setBackupError(null);
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => {
			const result = parseAndValidateBackup(String(reader.result || ""));
			if (!result.valid || !result.data) {
				setBackupError(result.error || "ব্যাকআপ ফাইলটি সঠিক নয়।");
				return;
			}
			setPendingRestore(result.data);
		};
		reader.readAsText(file);
	};
	const handleAppendToken = (token) => {
		setForm((prev) => ({
			...prev,
			smsTemplate: `${prev.smsTemplate}${prev.smsTemplate.endsWith(" ") ? "" : " "}${token}`
		}));
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "space-y-4",
		children: [
			!isInstalled && (isInstallable || isIOS) && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "bg-[#E3F2EC] border border-[#0F6B50]/20 rounded-2xl p-4 flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-3 min-w-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "w-10 h-10 rounded-xl bg-[#0F6B50] text-white flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Smartphone, { className: "w-5 h-5" })
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
							className: "text-sm font-bold text-[#0B533E]",
							children: ["হিসাবি", " অ্যাপ ফোনে ইনস্টল করুন"]
						}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#445C53]",
							children: isIOS ? "Safari-এর Share বাটন থেকে \"Add to Home Screen\" দিন।" : "ইন্টারনেট ছাড়াই দ্রুত ব্যবহার করতে হোম স্ক্রিনে রাখুন।"
						})]
					})]
				}), isInstallable && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: async () => {
						if (await install()) onToast("অ্যাপ ইনস্টল হয়েছে");
					},
					className: "px-4 min-h-[40px] rounded-xl bg-[#0F6B50] text-white text-xs font-bold shrink-0 cursor-pointer",
					children: "ইনস্টল"
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				type: "button",
				onClick: onOpenNotifications,
				className: "w-full bg-white rounded-2xl border border-[#DCE6E1] p-4 flex items-center justify-between gap-3 hover:border-[#0F6B50] transition-colors cursor-pointer text-left",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-3 min-w-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "w-10 h-10 rounded-xl bg-[#FEECEC] text-[#B91C1C] flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Bell, { className: "w-5 h-5" })
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-sm font-bold text-[#11221B]",
							children: "নোটিফিকেশন ও রিমাইন্ডার সেন্টার"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#687E76]",
							children: "বকেয়া বেতন, পরীক্ষার ফি ও শিট ফি-এর রিমাইন্ডার পাঠান"
						})]
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
					className: "px-2.5 py-1 rounded-lg bg-[#FEECEC] text-[#B91C1C] text-xs font-bold font-mono shrink-0",
					children: [notificationCount, "টি"]
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
				onSubmit: handleSaveSettings,
				className: "bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-4",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "text-base font-bold text-[#11221B]",
						children: "প্রতিষ্ঠান ও সেটিংস"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-3 p-3 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]",
						children: [
							form.logoDataUrl ? /* @__PURE__ */ import_jsx_runtime.jsx("img", {
								src: form.logoDataUrl,
								alt: "প্রতিষ্ঠানের লোগো",
								className: "w-14 h-14 rounded-xl object-cover border border-[#DCE6E1] bg-white shrink-0"
							}) : /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "w-14 h-14 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(ImagePlus, { className: "w-6 h-6" })
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex-1 min-w-0",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "text-xs font-bold text-[#11221B]",
										children: "সেন্টারের লোগো (অফলাইন)"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "text-[11px] text-[#687E76] mt-0.5",
										children: "রশিদ ও অ্যাপ হেডারে প্রদর্শিত হবে। ফোনেই সংরক্ষিত থাকে।"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex flex-wrap gap-2 mt-2",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => logoInputRef.current?.click(),
											className: "px-3 py-1.5 rounded-lg bg-[#0F6B50] text-white text-xs font-semibold cursor-pointer",
											children: form.logoDataUrl ? "লোগো পরিবর্তন" : "লোগো আপলোড"
										}), form.logoDataUrl && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: handleRemoveLogo,
											className: "px-3 py-1.5 rounded-lg bg-[#FEECEC] text-[#B91C1C] text-xs font-semibold flex items-center gap-1 cursor-pointer",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3 h-3" }), "মুছুন"]
										})]
									})
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								ref: logoInputRef,
								type: "file",
								accept: "image/*",
								onChange: handleLogoUpload,
								className: "hidden"
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "set-name",
									className: "text-xs font-semibold text-[#445C53]",
									children: "কোচিং সেন্টারের নাম"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "set-name",
									type: "text",
									placeholder: "আপনার প্রতিষ্ঠানের নাম লিখুন",
									value: form.centerName,
									onChange: (e) => setForm({
										...form,
										centerName: e.target.value
									}),
									className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "set-director",
									className: "text-xs font-semibold text-[#445C53]",
									children: "শিক্ষক / পরিচালকের নাম"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "set-director",
									type: "text",
									placeholder: "শিক্ষক বা পরিচালকের নাম",
									value: form.directorName,
									onChange: (e) => setForm({
										...form,
										directorName: e.target.value
									}),
									className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "set-phone",
									className: "text-xs font-semibold text-[#445C53]",
									children: "মোবাইল নম্বর"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "set-phone",
									type: "text",
									placeholder: "01XXXXXXXXX",
									value: form.phone,
									onChange: (e) => setForm({
										...form,
										phone: e.target.value
									}),
									className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm font-mono outline-none focus:border-[#0F6B50]"
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "set-address",
									className: "text-xs font-semibold text-[#445C53]",
									children: "ঠিকানা"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "set-address",
									type: "text",
									placeholder: "প্রতিষ্ঠানের ঠিকানা",
									value: form.address,
									onChange: (e) => setForm({
										...form,
										address: e.target.value
									}),
									className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
								})]
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
							htmlFor: "set-receipt-note",
							className: "text-xs font-semibold text-[#445C53]",
							children: "রশিদের নিচের বার্তা"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
							id: "set-receipt-note",
							type: "text",
							value: form.receiptNote,
							onChange: (e) => setForm({
								...form,
								receiptNote: e.target.value
							}),
							className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "space-y-2 pt-2 border-t border-[#EAF2EE]",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "set-sms-template",
									className: "text-xs font-bold text-[#11221B]",
									children: "SMS রিমাইন্ডার টেমপ্লেট"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setForm({
										...form,
										smsTemplate: DEFAULT_SMS_TEMPLATE
									}),
									className: "text-[11px] font-semibold text-[#0F6B50] hover:underline cursor-pointer",
									children: "ডিফল্ট টেমপ্লেট"
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
								id: "set-sms-template",
								rows: 4,
								value: form.smsTemplate,
								onChange: (e) => setForm({
									...form,
									smsTemplate: e.target.value
								}),
								className: "w-full p-3 rounded-xl border border-[#DCE6E1] text-xs sm:text-sm leading-relaxed outline-none focus:border-[#0F6B50]"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "flex flex-wrap gap-1.5",
								children: SMS_CHIPS.map((c) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => handleAppendToken(c.token),
									className: "px-2 py-1 rounded-lg bg-[#EAF2EE] hover:bg-[#DCE6E1] text-[#0B533E] text-[11px] font-medium cursor-pointer",
									children: ["+ ", c.label]
								}, c.token))
							})
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "submit",
						className: "w-full sm:w-auto px-6 min-h-[44px] rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Save, { className: "w-4 h-4" }), "সেটিংস সংরক্ষণ করুন"]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-3",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(CalendarSync, { className: "w-5 h-5 text-[#0F6B50]" }), /* @__PURE__ */ import_jsx_runtime.jsx("h3", {
							className: "text-sm sm:text-base font-bold text-[#11221B]",
							children: "নতুন মাস শুরু (Billing Rollover)"
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
						className: "text-xs text-[#687E76] leading-relaxed",
						children: [
							"বর্তমান মাস ",
							/* @__PURE__ */ import_jsx_runtime.jsx("strong", {
								className: "text-[#11221B]",
								children: data.settings.activeMonthLabel
							}),
							"-এর অপরিশোধিত বেতন সকল সক্রিয় শিক্ষার্থীর পূর্বের বকেয়ায় যুক্ত হয়ে নতুন মাসের হিসাব শুরু হবে।"
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex flex-col sm:flex-row gap-2.5",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("select", {
							"aria-label": "পরবর্তী মাস নির্বাচন",
							value: nextMonth,
							onChange: (e) => setNextMonth(e.target.value),
							className: "flex-1 min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-sm outline-none focus:border-[#0F6B50]",
							children: MONTH_OPTIONS.map((m) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
								value: m,
								children: m
							}, m))
						}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => setConfirmRollover(true),
							className: "px-5 min-h-[42px] rounded-xl bg-[#E3F2EC] text-[#0B533E] text-xs sm:text-sm font-bold cursor-pointer",
							children: "নতুন মাস চালু করুন"
						})]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-3",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
						className: "text-sm sm:text-base font-bold text-[#11221B]",
						children: "অফলাইন ব্যাকআপ ও রিস্টোর (JSON)"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
						className: "text-xs text-[#687E76]",
						children: ["এক ফোন থেকে অন্য ফোনে সব ক্লাস, ব্যাচ, শিক্ষার্থী, অন্যান্য ফি ও লেনদেন স্থানান্তর করতে JSON ব্যাকআপ ব্যবহার করুন।", data.settings.lastBackupAt && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "block mt-1 font-mono",
							children: ["সর্বশেষ ব্যাকআপ: ", new Date(data.settings.lastBackupAt).toLocaleString("bn-BD")]
						})]
					}),
					backupError && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "p-3 rounded-xl bg-[#FEECEC] text-[#B91C1C] text-xs font-medium",
						children: backupError
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: handleDownloadBackup,
								className: "min-h-[44px] rounded-xl bg-[#0F6B50] text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, { className: "w-4 h-4" }), "ব্যাকআপ ডাউনলোড"]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: () => backupInputRef.current?.click(),
								className: "min-h-[44px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Upload, { className: "w-4 h-4" }), "ব্যাকআপ রিস্টোর"]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								ref: backupInputRef,
								type: "file",
								accept: ".json,application/json",
								onChange: handleSelectRestoreFile,
								className: "hidden"
							})
						]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 flex items-center gap-3.5",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("img", {
					src: "/hishabi-logo.png",
					alt: `${APP_NAME_BN} (${APP_NAME_EN})`,
					className: "w-12 h-12 rounded-xl object-contain bg-white border border-[#DCE6E1] shrink-0"
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "min-w-0",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
							className: "text-sm font-bold text-[#11221B]",
							children: [
								APP_NAME_BN,
								" (",
								APP_NAME_EN,
								")"
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
							className: "text-xs text-[#687E76] mt-0.5",
							children: [
								"সংস্করণ ",
								APP_VERSION,
								" · সম্পূর্ণ অফলাইন কোচিং ও শিক্ষার্থী হিসাব ব্যবস্থাপনা"
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-[11px] text-[#0F6B50] font-medium mt-0.5",
							children: "সকল তথ্য আপনার ডিভাইসেই নিরাপদে সংরক্ষিত থাকে।"
						})
					]
				})]
			}),
			confirmRollover && /* @__PURE__ */ import_jsx_runtime.jsx(ConfirmDialog, {
				title: `"${nextMonth}" চালু করবেন?`,
				description: "সকল সক্রিয় শিক্ষার্থীর বর্তমান মাসের বকেয়া পূর্বের বকেয়ায় যুক্ত হবে এবং চলতি মাসের পরিশোধ ০ হবে।",
				confirmLabel: "হ্যাঁ, চালু করুন",
				danger: false,
				onConfirm: () => {
					onRolloverMonth(nextMonth);
					setConfirmRollover(false);
				},
				onCancel: () => setConfirmRollover(false)
			}),
			pendingRestore && /* @__PURE__ */ import_jsx_runtime.jsx(ConfirmDialog, {
				title: "ব্যাকআপ রিস্টোর করবেন?",
				description: `এই ফাইলে ${pendingRestore.students.length} জন শিক্ষার্থী, ${pendingRestore.batches.length}টি ব্যাচ ও ${pendingRestore.payments.length}টি পেমেন্ট রয়েছে। বর্তমান ডেটা প্রতিস্থাপিত হবে।`,
				confirmLabel: "রিস্টোর করুন",
				danger: false,
				onConfirm: () => {
					onRestoreBackup(pendingRestore);
					setPendingRestore(null);
				},
				onCancel: () => setPendingRestore(null)
			})
		]
	});
}
// src/components/views/StudentFormModal.tsx
function StudentFormModal({ classes, batches, initialStudent, onSave, onClose }) {
	const defaultBatch = initialStudent ? batches.find((b) => b.id === initialStudent.batchId) || batches[0] : batches[0];
	const defaultClass = initialStudent ? classes.find((c) => c.id === initialStudent.classId) || classes[0] : classes.find((c) => c.id === defaultBatch?.classId) || classes[0];
	const [name, setName] = import_react.useState(initialStudent?.name || "");
	const [classId, setClassId] = import_react.useState(defaultClass?.id || "");
	const [batchId, setBatchId] = import_react.useState(defaultBatch?.id || "");
	const [joinedDate, setJoinedDate] = import_react.useState(initialStudent?.joinedDate || getTodayISO());
	const [monthlyFee, setMonthlyFee] = import_react.useState(String(initialStudent?.monthlyFee ?? defaultBatch?.monthlyFee ?? 1500));
	const [previousDue, setPreviousDue] = import_react.useState(String(initialStudent?.previousDue ?? 0));
	const [studentPhone, setStudentPhone] = import_react.useState(initialStudent?.studentPhone || "");
	const [guardianName, setGuardianName] = import_react.useState(initialStudent?.guardianName || "");
	const [guardianRelation, setGuardianRelation] = import_react.useState(initialStudent?.guardianRelation || "বাবা");
	const [phone, setPhone] = import_react.useState(initialStudent?.phone || "");
	const [address, setAddress] = import_react.useState(initialStudent?.address || "");
	const [error, setError] = import_react.useState(null);
	const classBatches = batches.filter((b) => b.classId === classId);
	const availableBatches = classBatches.length > 0 ? classBatches : batches;
	const handleClassChange = (nextClassId) => {
		setClassId(nextClassId);
		const matching = batches.filter((b) => b.classId === nextClassId);
		if (matching.length > 0) {
			setBatchId(matching[0].id);
			if (!initialStudent) setMonthlyFee(String(matching[0].monthlyFee));
		}
	};
	const handleBatchChange = (nextBatchId) => {
		setBatchId(nextBatchId);
		const chosen = batches.find((b) => b.id === nextBatchId);
		if (chosen) {
			setClassId(chosen.classId);
			if (!initialStudent) setMonthlyFee(String(chosen.monthlyFee));
		}
	};
	const handleSubmit = (e) => {
		e.preventDefault();
		if (!name.trim()) {
			setError("শিক্ষার্থীর নাম লিখুন।");
			return;
		}
		if (!batchId) {
			setError("শিক্ষার্থী যোগ করার আগে \"ব্যাচ\" ট্যাব থেকে একটি ক্লাস ও ব্যাচ তৈরি করুন।");
			return;
		}
		const feeNum = Number(monthlyFee);
		if (!Number.isFinite(feeNum) || feeNum <= 0) {
			setError("সঠিক মাসিক বেতনের পরিমাণ লিখুন।");
			return;
		}
		const dueNum = Number(previousDue || 0);
		if (!Number.isFinite(dueNum) || dueNum < 0) {
			setError("পূর্বের বকেয়া ঋণাত্মক হতে পারবে না।");
			return;
		}
		if (!guardianName.trim()) {
			setError("অভিভাবকের নাম লিখুন।");
			return;
		}
		if (!phone.trim() || phone.trim().length < 8) {
			setError("সঠিক অভিভাবকের মোবাইল নম্বর লিখুন।");
			return;
		}
		const chosenClass = classes.find((c) => c.id === classId);
		const chosenBatch = batches.find((b) => b.id === batchId);
		setError(null);
		onSave({
			name: name.trim(),
			classId: chosenClass?.id || chosenBatch?.classId || classId,
			className: chosenClass?.name || chosenBatch?.className || "সাধারণ শ্রেণি",
			batchId,
			monthlyFee: Math.round(feeNum),
			previousDue: Math.round(dueNum),
			joinedDate: joinedDate || getTodayISO(),
			studentPhone: studentPhone.trim() || void 0,
			guardianName: guardianName.trim(),
			guardianRelation: guardianRelation.trim() || "বাবা",
			phone: phone.trim(),
			address: address.trim() || void 0
		});
	};
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "student-form-title",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
			onSubmit: handleSubmit,
			noValidate: true,
			className: "w-full sm:max-w-lg max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						id: "student-form-title",
						className: "text-base font-bold text-[#11221B]",
						children: initialStudent ? "শিক্ষার্থীর তথ্য সম্পাদনা" : "নতুন শিক্ষার্থী ভর্তি"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						"aria-label": "বন্ধ করুন",
						className: "w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "p-5 space-y-3.5 overflow-y-auto flex-1",
					children: [
						error && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							role: "alert",
							className: "px-3.5 py-2.5 rounded-xl bg-[#FEECEC] text-[#B91C1C] text-xs font-semibold",
							children: error
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "sm:col-span-2 space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "st-name",
									className: "text-xs font-semibold text-[#445C53]",
									children: "শিক্ষার্থীর নাম *"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "st-name",
									type: "text",
									value: name,
									onChange: (e) => setName(e.target.value),
									placeholder: "যেমন: তানজিম রহমান",
									className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "st-joined",
									className: "text-xs font-semibold text-[#445C53]",
									children: "ভর্তির তারিখ"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "st-joined",
									type: "date",
									value: joinedDate,
									onChange: (e) => setJoinedDate(e.target.value),
									className: "w-full px-2.5 py-2.5 rounded-xl border border-[#DCE6E1] text-xs font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "st-class",
									className: "text-xs font-semibold text-[#445C53]",
									children: "ক্লাস নির্বাচন *"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("select", {
									id: "st-class",
									value: classId,
									onChange: (e) => handleClassChange(e.target.value),
									className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] bg-white outline-none focus:border-[#0F6B50]",
									children: classes.map((c) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
										value: c.id,
										children: c.name
									}, c.id))
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "st-batch",
									className: "text-xs font-semibold text-[#445C53]",
									children: "ব্যাচ নির্বাচন *"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("select", {
									id: "st-batch",
									value: batchId,
									onChange: (e) => handleBatchChange(e.target.value),
									className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] bg-white outline-none focus:border-[#0F6B50]",
									children: availableBatches.map((b) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
										value: b.id,
										children: b.name
									}, b.id))
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "st-fee",
									className: "text-xs font-semibold text-[#445C53]",
									children: "মাসিক বেতন (৳) *"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "st-fee",
									type: "number",
									inputMode: "numeric",
									value: monthlyFee,
									onChange: (e) => setMonthlyFee(e.target.value),
									className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm font-mono font-semibold text-[#11221B] outline-none focus:border-[#0F6B50]"
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "st-due",
									className: "text-xs font-semibold text-[#445C53]",
									children: "পূর্বের বকেয়া (৳)"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "st-due",
									type: "number",
									inputMode: "numeric",
									value: previousDue,
									onChange: (e) => setPreviousDue(e.target.value),
									className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm font-mono font-semibold text-[#11221B] outline-none focus:border-[#0F6B50]"
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-3 gap-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "col-span-2 space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "st-guardian",
									className: "text-xs font-semibold text-[#445C53]",
									children: "অভিভাবকের নাম *"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "st-guardian",
									type: "text",
									value: guardianName,
									onChange: (e) => setGuardianName(e.target.value),
									placeholder: "যেমন: মো. করিম",
									className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "st-rel",
									className: "text-xs font-semibold text-[#445C53]",
									children: "সম্পর্ক"
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
									id: "st-rel",
									value: guardianRelation,
									onChange: (e) => setGuardianRelation(e.target.value),
									className: "w-full px-2.5 py-2.5 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] bg-white outline-none focus:border-[#0F6B50]",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("option", {
											value: "বাবা",
											children: "বাবা"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("option", {
											value: "মা",
											children: "মা"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("option", {
											value: "অভিভাবক",
											children: "অন্যান্য"
										})
									]
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "st-phone",
									className: "text-xs font-semibold text-[#445C53]",
									children: "অভিভাবকের মোবাইল *"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "st-phone",
									type: "tel",
									inputMode: "tel",
									value: phone,
									onChange: (e) => setPhone(e.target.value),
									placeholder: "017XXXXXXXX",
									className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "st-sphone",
									className: "text-xs font-semibold text-[#445C53]",
									children: "শিক্ষার্থীর মোবাইল (ঐচ্ছিক)"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "st-sphone",
									type: "tel",
									inputMode: "tel",
									value: studentPhone,
									onChange: (e) => setStudentPhone(e.target.value),
									placeholder: "017XXXXXXXX",
									className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
								htmlFor: "st-addr",
								className: "text-xs font-semibold text-[#445C53]",
								children: "ঠিকানা (ঐচ্ছিক)"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								id: "st-addr",
								type: "text",
								value: address,
								onChange: (e) => setAddress(e.target.value),
								placeholder: "এলাকা / গ্রাম",
								className: "w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
							})]
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "p-4 border-t border-[#EAF2EE] grid grid-cols-2 gap-2.5 shrink-0 bg-white",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[46px] rounded-xl text-sm font-semibold bg-[#EAF2EE] text-[#11221B] hover:bg-[#DCE6E1] transition-colors cursor-pointer",
						children: "বাতিল"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "submit",
						className: "min-h-[46px] rounded-xl text-sm font-bold bg-[#0F6B50] text-white hover:bg-[#0B533E] transition-colors cursor-pointer",
						children: initialStudent ? "পরিবর্তন সংরক্ষণ" : "শিক্ষার্থী যোগ করুন"
					})]
				})
			]
		})
	});
}
// src/components/views/StudentProfileView.tsx
function StudentProfileView({ data, student, onBack, onEditStudent, onToggleActive, onTransferBatch, onDeleteStudent, onPayNow, onOpenSMSComposer, onOpenReceipt, onReversePayment }) {
	const [historyTab, setHistoryTab] = import_react.useState("all");
	const [confirmDeleteStudent, setConfirmDeleteStudent] = import_react.useState(false);
	const [confirmReversePaymentId, setConfirmReversePaymentId] = import_react.useState(null);
	const [transferOpen, setTransferOpen] = import_react.useState(false);
	const [targetBatchId, setTargetBatchId] = import_react.useState(data.batches.find((b) => b.id !== student.batchId)?.id || student.batchId);
	const [updateFee, setUpdateFee] = import_react.useState(true);
	const ledger = computeStudentLedgerSummary(data, student);
	const att = getStudentAttendanceStats(student.id, data.attendance);
	const allStudentPayments = data.payments.filter((p) => p.studentId === student.id);
	const visiblePayments = historyTab === "all" ? allStudentPayments : allStudentPayments.filter((p) => p.feeType === historyTab);
	const statusColor = !student.active ? "bg-[#EAF2EE] text-[#687E76]" : ledger.status === "paid" ? "bg-[#E3F2EC] text-[#0B533E]" : ledger.status === "partial" ? "bg-[#FEF3E2] text-[#B45309]" : "bg-[#FEECEC] text-[#B91C1C]";
	const targetBatch = data.batches.find((b) => b.id === targetBatchId);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "space-y-4 max-w-3xl mx-auto",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex flex-wrap items-center justify-between gap-2 no-print",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					type: "button",
					onClick: onBack,
					className: "inline-flex items-center gap-1.5 min-h-[40px] px-2 -ml-2 text-sm font-semibold text-[#445C53] hover:text-[#11221B] cursor-pointer",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "w-4 h-4" }), "তালিকায় ফিরুন"]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-1.5",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => window.print(),
							"aria-label": "লেজার প্রিন্ট / PDF",
							className: "min-h-[38px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-xs font-semibold text-[#11221B] flex items-center gap-1.5 hover:bg-[#EAF2EE] cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Printer, { className: "w-3.5 h-3.5" }), "PDF"]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: onEditStudent,
							"aria-label": "তথ্য সম্পাদনা",
							className: "min-h-[38px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-xs font-semibold text-[#11221B] flex items-center gap-1.5 hover:bg-[#EAF2EE] cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(PenLine, { className: "w-3.5 h-3.5" }), "সম্পাদনা"]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => setConfirmDeleteStudent(true),
							"aria-label": "শিক্ষার্থী মুছে ফেলুন",
							className: "min-h-[38px] w-9 rounded-xl bg-[#FEECEC] text-[#B91C1C] flex items-center justify-center hover:opacity-90 cursor-pointer",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-4 h-4" })
						})
					]
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "space-y-4 print-surface",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
						className: "p-5 rounded-2xl bg-white border border-[#DCE6E1] space-y-4",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center gap-3.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "w-14 h-14 rounded-full flex items-center justify-center text-lg font-bold leading-none whitespace-nowrap shrink-0",
								style: {
									backgroundColor: `${student.avatarTone}1A`,
									color: student.avatarTone
								},
								children: student.initials
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "min-w-0 flex-1",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
											className: "text-xl font-bold text-[#11221B] truncate",
											children: student.name
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: `text-[11px] font-bold px-2.5 py-0.5 rounded-lg ${statusColor}`,
											children: student.active ? getStatusLabelBn(ledger.status) : "নিষ্ক্রিয়"
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
										className: "text-sm text-[#445C53] mt-0.5",
										children: [
											student.className,
											" · ",
											getBatchName(data.batches, student.batchId)
										]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
										className: "text-xs text-[#687E76] mt-0.5",
										children: [
											"ভর্তি: ",
											formatDateBn(student.joinedDate),
											student.studentPhone ? ` · শিক্ষার্থী: ${student.studentPhone}` : "",
											student.address ? ` · ${student.address}` : ""
										]
									})
								]
							})]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-2 sm:grid-cols-4 gap-2 no-print",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("a", {
									href: `tel:${student.phone}`,
									className: "min-h-[42px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#DCE6E1] transition-colors",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Phone, { className: "w-4 h-4 shrink-0" }), "কল"]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => onOpenSMSComposer(student),
									className: "min-h-[42px] rounded-xl bg-[#E3F2EC] text-[#0B533E] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#D5EBE2] transition-colors cursor-pointer",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(MessageSquare, { className: "w-4 h-4 shrink-0" }), "SMS লিখুন"]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => {
										setTargetBatchId(data.batches.find((b) => b.id !== student.batchId)?.id || student.batchId);
										setTransferOpen(true);
									},
									disabled: data.batches.length < 2,
									className: "min-h-[42px] rounded-xl bg-white border border-[#DCE6E1] text-[#11221B] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#EAF2EE] disabled:opacity-50 cursor-pointer",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(ArrowRightLeft, { className: "w-3.5 h-3.5 shrink-0" }), "ব্যাচ বদল"]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => onToggleActive(student.id),
									className: `min-h-[42px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${student.active ? "bg-white border border-[#DCE6E1] text-[#445C53] hover:bg-[#FEECEC] hover:text-[#B91C1C]" : "bg-[#0F6B50] text-white"}`,
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Power, { className: "w-3.5 h-3.5 shrink-0" }), student.active ? "নিষ্ক্রিয় করুন" : "সক্রিয় করুন"]
								})
							]
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "px-4 py-3 rounded-2xl bg-white border border-[#DCE6E1] flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
							className: "text-xs text-[#687E76]",
							children: [
								"অভিভাবক (",
								student.guardianRelation,
								")"
							]
						}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-sm font-bold text-[#11221B]",
							children: student.guardianName
						})] }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "text-sm font-mono font-semibold text-[#445C53] tabular-nums",
							children: student.phone
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-1 md:grid-cols-2 gap-3",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
							className: "p-4 rounded-2xl bg-white border border-[#DCE6E1] space-y-3",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
										className: "text-sm font-bold text-[#11221B]",
										children: "মাসিক বেতন লেজার"
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "text-[11px] font-bold font-mono text-[#0F6B50]",
										children: [formatCurrency(ledger.monthlyFee), "/মাস"]
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "grid grid-cols-3 gap-2 text-xs",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-[#687E76]",
											children: "পূর্বের বকেয়া"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-sm font-bold font-mono text-[#B91C1C] mt-0.5",
											children: formatCurrency(ledger.previousTuitionDue)
										})] }),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-[#687E76]",
											children: "জমা (চলতি)"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-sm font-bold font-mono text-[#0F6B50] mt-0.5",
											children: formatCurrency(ledger.currentMonthTuitionPaid)
										})] }),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-[#687E76]",
											children: "বেতন বকেয়া"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-sm font-bold font-mono text-[#B91C1C] mt-0.5",
											children: formatCurrency(ledger.totalTuitionDue)
										})] })
									]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => onPayNow(student.id, "tuition"),
									className: "w-full min-h-[42px] rounded-xl bg-[#0F6B50] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#0B533E] cursor-pointer no-print",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(CreditCard, { className: "w-4 h-4" }), "মাসিক বেতন রেকর্ড করুন"]
								})
							]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
							className: "p-4 rounded-2xl bg-white border border-[#DCE6E1] space-y-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
									className: "text-sm font-bold text-[#11221B]",
									children: "অন্যান্য ফি লেজার"
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "text-[11px] font-bold font-mono text-[#B45309]",
									children: ["বকেয়া ", formatCurrency(ledger.otherFeesDue)]
								})]
							}), ledger.otherFeeDetails.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#687E76] py-2",
								children: "কোনো অন্যান্য ফি নির্ধারিত নেই।"
							}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "space-y-1.5",
								children: ledger.otherFeeDetails.map(({ feeItem, paidAmount, dueAmount }) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#EAF2EE] last:border-b-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "font-semibold text-[#11221B] truncate",
											children: feeItem.title
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
											className: "text-[11px] text-[#687E76]",
											children: [
												"জমা ",
												formatCurrency(paidAmount),
												" / ",
												formatCurrency(feeItem.amount)
											]
										})]
									}), dueAmount > 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => onPayNow(student.id, "other", feeItem.id),
										className: "px-2.5 py-1 rounded-lg bg-[#FEF3E2] text-[#B45309] font-bold font-mono shrink-0 cursor-pointer no-print",
										children: [formatCurrency(dueAmount), " দিন"]
									}) : /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-[#0F6B50] font-bold shrink-0",
										children: "পরিশোধিত"
									})]
								}, feeItem.id))
							})]
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "sm:col-span-2 p-4 rounded-2xl bg-[#E3F2EC] border border-[#0F6B50]/15 grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#0B533E]",
								children: "সর্বমোট পরিশোধিত (সব খাত)"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xl font-bold font-mono tabular-nums text-[#0B533E] mt-0.5",
								children: formatCurrency(ledger.totalPaidAll)
							})] }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#0B533E]",
								children: "সর্বমোট বকেয়া (বেতন + অন্যান্য)"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: `text-xl font-bold font-mono tabular-nums mt-0.5 ${ledger.totalDueAll > 0 ? "text-[#B91C1C]" : "text-[#0B533E]"}`,
								children: formatCurrency(ledger.totalDueAll)
							})] })]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
							className: "p-4 rounded-2xl bg-white border border-[#DCE6E1] flex flex-col justify-between",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
										className: "text-xs font-bold text-[#11221B]",
										children: "উপস্থিতি"
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "text-sm font-bold font-mono text-[#0F6B50]",
										children: [att.pct, "%"]
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "w-full h-2 rounded-full bg-[#EAF2EE] my-2 overflow-hidden",
									children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "h-full rounded-full bg-[#0F6B50]",
										style: { width: `${att.pct}%` }
									})
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
									className: "text-[11px] text-[#687E76]",
									children: [
										"উপস্থিত ",
										att.present,
										" · অনুপস্থিত ",
										att.absent
									]
								})
							]
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
						className: "space-y-2.5",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex flex-wrap items-center justify-between gap-2 px-0.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
								className: "text-base font-bold text-[#11221B]",
								children: [
									"আর্থিক লেনদেনের ইতিহাস (",
									visiblePayments.length,
									"টি)"
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "flex items-center gap-1 p-0.5 bg-white rounded-xl border border-[#DCE6E1] no-print",
								children: [
									{
										id: "all",
										label: "সব"
									},
									{
										id: "tuition",
										label: "মাসিক বেতন"
									},
									{
										id: "other",
										label: "অন্যান্য ফি"
									}
								].map((t) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setHistoryTab(t.id),
									className: `px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${historyTab === t.id ? "bg-[#0F6B50] text-white" : "text-[#445C53] hover:bg-[#EAF2EE]"}`,
									children: t.label
								}, t.id))
							})]
						}), visiblePayments.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "p-6 rounded-2xl bg-white border border-[#DCE6E1] text-center text-sm text-[#687E76]",
							children: "এই খাতে এখনো কোনো পেমেন্ট রেকর্ড নেই।"
						}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "bg-white rounded-2xl border border-[#DCE6E1] divide-y divide-[#EAF2EE] overflow-hidden",
							children: visiblePayments.map((pay) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "px-4 py-3 flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => onOpenReceipt(pay),
									className: "flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer hover:opacity-85",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: `w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${pay.feeType === "tuition" ? "bg-[#E3F2EC] text-[#0B533E]" : "bg-[#FEF3E2] text-[#B45309]"}`,
										children: /* @__PURE__ */ import_jsx_runtime.jsx(Receipt, { className: "w-4 h-4" })
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
											className: "text-sm font-bold text-[#11221B] truncate",
											children: [
												pay.categoryLabel,
												" · ",
												getMethodDisplayBn(pay.method, pay.mobileProvider)
											]
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
											className: "text-xs text-[#687E76] flex flex-wrap items-center gap-x-1.5 font-mono",
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsx(Calendar, { className: "w-3 h-3 shrink-0" }),
												/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: pay.dateLabel }),
												/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: ["· ", pay.monthLabel] }),
												pay.transactionId && /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: ["· Trx: ", pay.transactionId] })
											]
										})]
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-2 shrink-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "text-sm font-bold font-mono tabular-nums text-[#0F6B50]",
										children: ["+", formatCurrency(pay.amount)]
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => setConfirmReversePaymentId(pay.id),
										"aria-label": `পেমেন্ট ${pay.receiptNo} বাতিল করুন`,
										className: "w-8 h-8 rounded-lg text-[#687E76] hover:bg-[#FEECEC] hover:text-[#B91C1C] flex items-center justify-center cursor-pointer no-print",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3.5 h-3.5" })
									})]
								})]
							}, pay.id))
						})]
					}),
					student.feeHistory && student.feeHistory.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
						className: "space-y-2",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
							className: "text-sm font-bold text-[#11221B] flex items-center gap-1.5 px-0.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(History, { className: "w-4 h-4 text-[#0F6B50]" }), "বেতন পরিবর্তনের ইতিহাস"]
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "bg-white rounded-2xl border border-[#DCE6E1] divide-y divide-[#EAF2EE] overflow-hidden",
							children: student.feeHistory.map((fh) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "px-4 py-2.5 flex items-center justify-between gap-3 text-xs",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "font-semibold text-[#11221B]",
									children: fh.oldFee === 0 ? `প্রাথমিক নির্ধারণ: ${formatCurrency(fh.newFee)}` : `${formatCurrency(fh.oldFee)} → ${formatCurrency(fh.newFee)}`
								}), fh.reason && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[#687E76]",
									children: fh.reason
								})] }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-mono text-[#687E76] shrink-0",
									children: formatDateBn(fh.dateISO)
								})]
							}, fh.id))
						})]
					})
				]
			}),
			transferOpen && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#11221B]/45 backdrop-blur-xs",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "w-full max-w-sm bg-white rounded-2xl border border-[#DCE6E1] shadow-xl overflow-hidden",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
							className: "text-base font-bold text-[#11221B]",
							children: "ব্যাচ পরিবর্তন"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => setTransferOpen(false),
							"aria-label": "বন্ধ করুন",
							className: "w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "p-5 space-y-3.5",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
								className: "text-xs text-[#687E76]",
								children: ["বর্তমান ব্যাচ: ", /* @__PURE__ */ import_jsx_runtime.jsx("strong", {
									className: "text-[#11221B]",
									children: getBatchName(data.batches, student.batchId)
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									htmlFor: "transfer-batch",
									className: "text-xs font-semibold text-[#445C53]",
									children: "নতুন ব্যাচ নির্বাচন করুন"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("select", {
									id: "transfer-batch",
									value: targetBatchId,
									onChange: (e) => setTargetBatchId(e.target.value),
									className: "w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm bg-white outline-none focus:border-[#0F6B50]",
									children: data.batches.filter((b) => b.id !== student.batchId).map((b) => /* @__PURE__ */ import_jsx_runtime.jsxs("option", {
										value: b.id,
										children: [
											b.name,
											" (",
											b.className,
											" · ",
											formatCurrency(b.monthlyFee),
											")"
										]
									}, b.id))
								})]
							}),
							targetBatch && /* @__PURE__ */ import_jsx_runtime.jsxs("label", {
								className: "flex items-start gap-2 text-xs text-[#445C53] cursor-pointer",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									type: "checkbox",
									checked: updateFee,
									onChange: (e) => setUpdateFee(e.target.checked),
									className: "mt-0.5 accent-[#0F6B50]"
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
									"মাসিক বেতন নতুন ব্যাচের নির্ধারিত ফি (",
									formatCurrency(targetBatch.monthlyFee),
									")-এ পরিবর্তন করুন"
								] })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "grid grid-cols-2 gap-2 pt-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setTransferOpen(false),
									className: "min-h-[42px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-xs font-semibold cursor-pointer",
									children: "বাতিল"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => {
										onTransferBatch(student.id, targetBatchId, updateFee);
										setTransferOpen(false);
									},
									className: "min-h-[42px] rounded-xl bg-[#0F6B50] text-white text-xs font-bold cursor-pointer",
									children: "স্থানান্তর করুন"
								})]
							})
						]
					})]
				})
			}),
			confirmDeleteStudent && /* @__PURE__ */ import_jsx_runtime.jsx(ConfirmDialog, {
				title: "শিক্ষার্থী মুছে ফেলবেন?",
				description: `${student.name}-কে তালিকা থেকে মুছে ফেলা হবে। পূর্বের পেমেন্ট রশিদগুলো রিপোর্টে সংরক্ষিত থাকবে।`,
				confirmLabel: "হ্যাঁ, মুছে ফেলুন",
				onConfirm: () => {
					onDeleteStudent(student.id);
					setConfirmDeleteStudent(false);
				},
				onCancel: () => setConfirmDeleteStudent(false)
			}),
			confirmReversePaymentId && /* @__PURE__ */ import_jsx_runtime.jsx(ConfirmDialog, {
				title: "পেমেন্টটি বাতিল করবেন?",
				description: "এই পেমেন্ট মুছে ফেললে সংশ্লিষ্ট বেতন বা অন্যান্য ফি-এর বকেয়া স্বয়ংক্রিয়ভাবে আগের অবস্থায় ফিরে যাবে।",
				confirmLabel: "বাতিল করুন",
				onConfirm: () => {
					onReversePayment(confirmReversePaymentId);
					setConfirmReversePaymentId(null);
				},
				onCancel: () => setConfirmReversePaymentId(null)
			})
		]
	});
}
// src/components/views/StudentsView.tsx
var STATUS_TABS = [
	{
		id: "all",
		label: "সকল"
	},
	{
		id: "due",
		label: "বকেয়া"
	},
	{
		id: "partial",
		label: "আংশিক"
	},
	{
		id: "paid",
		label: "পরিশোধিত"
	}
];
function StudentsView({ data, searchQuery, onSearchChange, statusFilter, onStatusFilterChange, batchFilter, onBatchFilterChange, activeFilter, onActiveFilterChange, onSelectStudent, onOpenAddStudent }) {
	const filtered = filterStudents(data.students, data.batches, data.otherFeeItems, searchQuery, statusFilter, batchFilter, activeFilter);
	const activeCount = data.students.filter((s) => s.active).length;
	const inactiveCount = data.students.length - activeCount;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
					className: "text-xl font-bold text-[#11221B]",
					children: "শিক্ষার্থী তালিকা"
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
					className: "text-xs text-[#687E76] font-mono tabular-nums mt-0.5",
					children: [
						filtered.length,
						" / ",
						data.students.length,
						" জন (সক্রিয় ",
						activeCount,
						" · নিষ্ক্রিয়",
						" ",
						inactiveCount,
						")"
					]
				})] }), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					type: "button",
					onClick: onOpenAddStudent,
					className: "min-h-[44px] px-4 rounded-xl bg-[#0F6B50] text-white text-sm font-bold flex items-center gap-1.5 hover:bg-[#0B533E] transition-colors cursor-pointer whitespace-nowrap shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(UserPlus, { className: "w-4 h-4" }), "নতুন শিক্ষার্থী"]
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "sm:col-span-2 relative",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx(Search, { className: "w-4 h-4 text-[#687E76] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" }),
						/* @__PURE__ */ import_jsx_runtime.jsx("input", {
							type: "text",
							value: searchQuery,
							onChange: (e) => onSearchChange(e.target.value),
							placeholder: "নাম, ক্লাস, ব্যাচ, অভিভাবক বা ফোন দিয়ে খুঁজুন...",
							"aria-label": "শিক্ষার্থী খুঁজুন",
							className: "w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-white border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
						}),
						searchQuery && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => onSearchChange(""),
							"aria-label": "সার্চ মুছুন",
							className: "absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
						})
					]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "relative",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("select", {
						"aria-label": "ব্যাচ অনুযায়ী ফিল্টার",
						value: batchFilter,
						onChange: (e) => onBatchFilterChange(e.target.value),
						className: "w-full min-h-[44px] pl-3.5 pr-9 rounded-xl bg-white border border-[#DCE6E1] text-sm font-medium text-[#11221B] outline-none focus:border-[#0F6B50] cursor-pointer appearance-none",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: "all",
							children: "সকল ব্যাচ"
						}), data.batches.map((b) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: b.id,
							children: b.name
						}, b.id))]
					}), /* @__PURE__ */ import_jsx_runtime.jsx(ChevronDown, { className: "w-4 h-4 text-[#687E76] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" })]
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "flex items-center gap-2 overflow-x-auto no-scrollbar",
					children: STATUS_TABS.map((tab) => {
						const active = statusFilter === tab.id;
						return /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => onStatusFilterChange(tab.id),
							className: `min-h-[38px] px-4 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${active ? "bg-[#0F6B50] text-white" : "bg-white border border-[#DCE6E1] text-[#445C53] hover:bg-[#EAF2EE]"}`,
							children: tab.label
						}, tab.id);
					})
				}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "flex items-center gap-1 p-0.5 bg-white rounded-xl border border-[#DCE6E1] shrink-0",
					children: [
						{
							id: "active",
							label: "সক্রিয়"
						},
						{
							id: "inactive",
							label: "নিষ্ক্রিয়"
						},
						{
							id: "all",
							label: "সব"
						}
					].map((opt) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => onActiveFilterChange(opt.id),
						className: `px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${activeFilter === opt.id ? "bg-[#E3F2EC] text-[#0B533E]" : "text-[#687E76] hover:text-[#11221B]"}`,
						children: opt.label
					}, opt.id))
				})]
			}),
			filtered.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "bg-white rounded-2xl border border-[#DCE6E1] p-8 text-center space-y-2.5",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-base font-bold text-[#11221B]",
						children: "কোনো শিক্ষার্থী পাওয়া যায়নি"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("p", {
						className: "text-sm text-[#687E76]",
						children: "সার্চ বা ফিল্টার পরিবর্তন করুন অথবা নতুন শিক্ষার্থী যোগ করুন।"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center justify-center gap-2 pt-1",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => {
								onSearchChange("");
								onStatusFilterChange("all");
								onBatchFilterChange("all");
								onActiveFilterChange("active");
							},
							className: "min-h-[42px] px-4 rounded-xl text-xs font-bold bg-[#EAF2EE] text-[#11221B] cursor-pointer",
							children: "ফিল্টার রিসেট"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: onOpenAddStudent,
							className: "min-h-[42px] px-4 rounded-xl text-xs font-bold bg-[#0F6B50] text-white cursor-pointer",
							children: "নতুন শিক্ষার্থী"
						})]
					})
				]
			}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-2.5",
				children: filtered.map((st) => {
					const due = getStudentDue(st, data.otherFeeItems);
					const status = getStudentStatus(st, data.otherFeeItems);
					const statusClass = !st.active ? "text-[#687E76]" : status === "paid" ? "text-[#0F6B50]" : status === "partial" ? "text-[#B45309]" : "text-[#B91C1C]";
					return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => onSelectStudent(st.id),
						className: `p-3.5 rounded-2xl bg-white border border-[#DCE6E1] flex items-center justify-between gap-3 text-left hover:border-[#0F6B50]/50 hover:bg-[#FAFDFB] transition-colors cursor-pointer ${st.active ? "" : "opacity-70"}`,
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center gap-3 min-w-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "w-11 h-11 rounded-full flex items-center justify-center text-[13px] font-bold leading-none whitespace-nowrap shrink-0",
								style: {
									backgroundColor: `${st.avatarTone}1A`,
									color: st.avatarTone
								},
								children: st.initials
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[15px] font-bold text-[#11221B] truncate",
									children: st.name
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
									className: "text-xs text-[#687E76] truncate",
									children: [
										st.className,
										" · ",
										getBatchName(data.batches, st.batchId),
										!st.active ? " · নিষ্ক্রিয়" : ""
									]
								})]
							})]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "text-right shrink-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: `text-sm font-bold font-mono tabular-nums ${statusClass}`,
								children: due > 0 ? formatCurrency(due) : "৳ 0"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: `text-[11px] font-semibold ${statusClass}`,
								children: st.active ? getStatusLabelBn(status) : "নিষ্ক্রিয়"
							})]
						})]
					}, st.id);
				})
			})
		]
	});
}
// src/App.tsx
/**
* Loads persisted user data without ever seeding demo or sample records.
* Migrates real user data safely from any legacy storage key if present.
*/
function loadInitialData() {
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (raw) {
			const check = parseAndValidateBackup(raw);
			if (check.valid && check.data) return check.data;
		}
		for (const oldKey of LEGACY_STORAGE_KEYS) {
			const legacyRaw = window.localStorage.getItem(oldKey);
			if (!legacyRaw) continue;
			const check = parseAndValidateBackup(legacyRaw);
			if (check.valid && check.data) {
				if (!(check.data.settings.centerName === "প্রজ্ঞা একাডেমি" && check.data.students.some((s) => s.id === "st-1" && s.name === "তানভীর আহমেদ") && check.data.students.length === 7 && check.data.payments.length <= 6)) return check.data;
			}
		}
		return createEmptyAppData();
	} catch {
		return createEmptyAppData();
	}
}
function App() {
	const [data, setData] = import_react.useState(loadInitialData);
	const [showSplash, setShowSplash] = import_react.useState(true);
	const [splashFading, setSplashFading] = import_react.useState(false);
	const [activeTab, setActiveTab] = import_react.useState("home");
	const [accountsSubTab, setAccountsSubTab] = import_react.useState("collect");
	const [selectedStudentId, setSelectedStudentId] = import_react.useState(null);
	const [preselectedPayment, setPreselectedPayment] = import_react.useState(null);
	const [studentSearch, setStudentSearch] = import_react.useState("");
	const [studentStatusFilter, setStudentStatusFilter] = import_react.useState("all");
	const [studentBatchFilter, setStudentBatchFilter] = import_react.useState("all");
	const [studentActiveFilter, setStudentActiveFilter] = import_react.useState("active");
	const [studentModalMode, setStudentModalMode] = import_react.useState(null);
	const [activeReceipt, setActiveReceipt] = import_react.useState(null);
	const [smsStudent, setSmsStudent] = import_react.useState(null);
	const [notifOpen, setNotifOpen] = import_react.useState(false);
	const [toast, setToast] = import_react.useState(null);
	import_react.useEffect(() => {
		const fadeTimer = window.setTimeout(() => setSplashFading(true), 450);
		const hideTimer = window.setTimeout(() => setShowSplash(false), 750);
		return () => {
			window.clearTimeout(fadeTimer);
			window.clearTimeout(hideTimer);
		};
	}, []);
	import_react.useEffect(() => {
		try {
			window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
		} catch {}
	}, [data]);
	import_react.useEffect(() => {
		let cleanup;
		const handleBackAction = () => {
			if (notifOpen) {
				setNotifOpen(false);
				return true;
			}
			if (smsStudent) {
				setSmsStudent(null);
				return true;
			}
			if (activeReceipt) {
				setActiveReceipt(null);
				return true;
			}
			if (studentModalMode) {
				setStudentModalMode(null);
				return true;
			}
			if (selectedStudentId) {
				setSelectedStudentId(null);
				return true;
			}
			if (activeTab !== "home") {
				setActiveTab("home");
				return true;
			}
			return false;
		};
		const capApp = window.Capacitor?.Plugins?.App;
		if (capApp?.addListener) {
			let handle;
			capApp.addListener("backButton", () => {
				if (!handleBackAction() && capApp.exitApp) capApp.exitApp();
			}).then((h) => {
				handle = h;
			}).catch(() => {});
			cleanup = () => {
				try {
					handle?.remove();
				} catch {}
			};
		}
		return cleanup;
	}, [
		notifOpen,
		smsStudent,
		activeReceipt,
		studentModalMode,
		selectedStudentId,
		activeTab
	]);
	const showToast = (message) => {
		setToast(message);
		window.setTimeout(() => {
			setToast((prev) => prev === message ? null : prev);
		}, 2800);
	};
	const summary = import_react.useMemo(() => computeDashboardSummary(data), [data]);
	const classSummaries = import_react.useMemo(() => computeClassSummaries(data), [data]);
	const batchSummaries = import_react.useMemo(() => computeBatchSummaries(data), [data]);
	const notifications = import_react.useMemo(() => buildNotifications(data), [data]);
	const selectedStudent = selectedStudentId ? data.students.find((s) => s.id === selectedStudentId) || null : null;
	const handleTabChange = (tab) => {
		setActiveTab(tab);
		setSelectedStudentId(null);
	};
	const handleOpenStudent = (studentId) => {
		setSelectedStudentId(studentId);
		setActiveTab("students");
	};
	const handlePayNow = (studentId, feeType, otherFeeId) => {
		setPreselectedPayment({
			studentId,
			feeType,
			otherFeeId
		});
		setSelectedStudentId(null);
		setAccountsSubTab("collect");
		setActiveTab("accounts");
	};
	const handleRecordPayment = (input) => {
		const { nextData, receipt } = recordPayment(data, input);
		setData(nextData);
		showToast(`পেমেন্ট সফল: ${receipt.receiptNo}`);
		return receipt;
	};
	const handleReversePayment = (paymentId) => {
		setData((prev) => reversePayment(prev, paymentId));
		showToast("পেমেন্ট বাতিল করে বকেয়া হালনাগাদ করা হয়েছে");
	};
	const handleSaveClass = (cls, editId) => {
		if (editId) {
			setData((prev) => ({
				...prev,
				classes: prev.classes.map((c) => c.id === editId ? {
					...c,
					...cls
				} : c),
				batches: prev.batches.map((b) => b.classId === editId ? {
					...b,
					className: cls.name
				} : b),
				students: prev.students.map((s) => s.classId === editId ? {
					...s,
					className: cls.name
				} : s)
			}));
			showToast("ক্লাসের তথ্য হালনাগাদ হয়েছে");
		} else {
			const next = {
				...cls,
				id: `cls-${Date.now()}`
			};
			setData((prev) => ({
				...prev,
				classes: [...prev.classes, next]
			}));
			showToast(`নতুন ক্লাস "${cls.name}" তৈরি হয়েছে`);
		}
	};
	const handleDeleteClass = (classId) => {
		setData((prev) => ({
			...prev,
			classes: prev.classes.filter((c) => c.id !== classId)
		}));
		showToast("ক্লাস মুছে ফেলা হয়েছে");
	};
	const handleSaveBatch = (batch, editId) => {
		if (editId) {
			setData((prev) => ({
				...prev,
				batches: prev.batches.map((b) => b.id === editId ? {
					...b,
					...batch
				} : b)
			}));
			showToast("ব্যাচের তথ্য হালনাগাদ হয়েছে");
		} else {
			const next = {
				...batch,
				id: `b-${Date.now()}`
			};
			setData((prev) => ({
				...prev,
				batches: [next, ...prev.batches]
			}));
			showToast(`নতুন ব্যাচ "${batch.name}" তৈরি হয়েছে`);
		}
	};
	const handleDeleteBatch = (batchId) => {
		setData((prev) => ({
			...prev,
			batches: prev.batches.filter((b) => b.id !== batchId)
		}));
		showToast("ব্যাচ মুছে ফেলা হয়েছে");
	};
	const handleSaveStudent = (values) => {
		if (studentModalMode === "edit" && selectedStudent) {
			setData((prev) => updateStudent(prev, selectedStudent.id, values));
			showToast("শিক্ষার্থীর তথ্য হালনাগাদ হয়েছে");
		} else {
			setData((prev) => addStudent(prev, values));
			showToast(`${values.name}-কে তালিকাভুক্ত করা হয়েছে`);
		}
		setStudentModalMode(null);
	};
	const handleToggleStudentActive = (studentId) => {
		const target = data.students.find((s) => s.id === studentId);
		setData((prev) => toggleStudentActive(prev, studentId));
		showToast(target?.active ? "শিক্ষার্থী নিষ্ক্রিয় করা হয়েছে" : "শিক্ষার্থী পুনরায় সক্রিয় করা হয়েছে");
	};
	const handleTransferStudentBatch = (studentId, targetBatchId, updateFeeToBatchDefault) => {
		setData((prev) => transferStudentBatch(prev, studentId, targetBatchId, updateFeeToBatchDefault));
		showToast("ব্যাচ পরিবর্তন সম্পন্ন হয়েছে");
	};
	const handleDeleteStudent = (studentId) => {
		setData((prev) => deleteStudent(prev, studentId));
		setSelectedStudentId(null);
		showToast("শিক্ষার্থী তালিকা থেকে মুছে ফেলা হয়েছে");
	};
	const handleCreateOtherFee = (payload) => {
		setData((prev) => createOtherFeeItem(prev, payload));
		showToast(`"${payload.title}" তৈরি ও Assign হয়েছে`);
	};
	const handleDeleteOtherFee = (feeId) => {
		setData((prev) => deleteOtherFeeItem(prev, feeId));
		showToast("অন্যান্য ফি মুছে ফেলা হয়েছে");
	};
	const handleSaveAttendance = (batchId, dateISO, presentIds, absentIds) => {
		setData((prev) => saveBatchAttendance(prev, batchId, dateISO, presentIds, absentIds));
		showToast(`হাজিরা সংরক্ষিত (উপস্থিত ${presentIds.length}, অনুপস্থিত ${absentIds.length})`);
	};
	const handleAddExpense = (payload) => {
		setData((prev) => saveExpense(prev, payload));
		showToast("খরচ সংরক্ষিত হয়েছে");
	};
	const handleDeleteExpense = (expenseId) => {
		setData((prev) => deleteExpense(prev, expenseId));
		showToast("খরচের এন্ট্রি মুছে ফেলা হয়েছে");
	};
	const handleUpdateSettings = (settings) => {
		setData((prev) => ({
			...prev,
			settings
		}));
	};
	const handleRolloverMonth = (nextMonth) => {
		setData((prev) => resetMonthlyBillingCycle(prev, nextMonth));
		showToast(`নতুন মাস "${nextMonth}" চালু হয়েছে`);
	};
	const handleRestoreBackup = (restored) => {
		setData(restored);
		setSelectedStudentId(null);
		setActiveTab("home");
		showToast("ব্যাকআপ সফলভাবে রিস্টোর হয়েছে");
	};
	const handleOpenReceiptById = (paymentId) => {
		const found = data.payments.find((p) => p.id === paymentId);
		if (found) setActiveReceipt(found);
	};
	const receiptStudent = activeReceipt ? data.students.find((s) => s.id === activeReceipt.studentId) : void 0;
	const receiptLedger = receiptStudent ? computeStudentLedgerSummary(data, receiptStudent) : void 0;
	return /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [showSplash && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		"aria-hidden": "true",
		className: `fixed inset-0 z-[100] bg-[#F4F7F5] flex flex-col items-center justify-center gap-3 transition-opacity duration-300 no-print ${splashFading ? "opacity-0 pointer-events-none" : "opacity-100"}`,
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("img", {
			src: "/hishabi-logo.png",
			alt: `হিসাবি (Hishabi)`,
			className: "w-24 h-24 rounded-2xl object-contain bg-white shadow-sm border border-[#DCE6E1]"
		}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "text-center",
			children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "text-2xl font-bold text-[#11221B] leading-tight",
				children: "হিসাবি"
			}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
				className: "text-sm font-semibold text-[#0F6B50] tracking-wide",
				children: "Hishabi"
			})]
		})]
	}), /* @__PURE__ */ import_jsx_runtime.jsxs(AppShell, {
		settings: data.settings,
		activeTab,
		onTabChange: handleTabChange,
		notificationCount: notifications.length,
		onOpenNotifications: () => setNotifOpen(true),
		children: [
			activeTab === "home" && /* @__PURE__ */ import_jsx_runtime.jsx(DashboardView, {
				data,
				summary,
				batchSummaries,
				onCollectFee: () => {
					setAccountsSubTab("collect");
					setActiveTab("accounts");
				},
				onAddStudent: () => setStudentModalMode("add"),
				onAddExpense: () => {
					setAccountsSubTab("expenses");
					setActiveTab("accounts");
				},
				onViewDueList: () => {
					setStudentActiveFilter("active");
					setStudentStatusFilter("due");
					setStudentSearch("");
					setSelectedStudentId(null);
					setActiveTab("students");
				},
				onViewBatches: () => handleTabChange("batches"),
				onSelectStudent: handleOpenStudent,
				onOpenReceipt: handleOpenReceiptById
			}),
			activeTab === "students" && (selectedStudent ? /* @__PURE__ */ import_jsx_runtime.jsx(StudentProfileView, {
				data,
				student: selectedStudent,
				onBack: () => setSelectedStudentId(null),
				onEditStudent: () => setStudentModalMode("edit"),
				onToggleActive: handleToggleStudentActive,
				onTransferBatch: handleTransferStudentBatch,
				onDeleteStudent: handleDeleteStudent,
				onPayNow: handlePayNow,
				onOpenSMSComposer: (stu) => setSmsStudent(stu),
				onOpenReceipt: setActiveReceipt,
				onReversePayment: handleReversePayment
			}) : /* @__PURE__ */ import_jsx_runtime.jsx(StudentsView, {
				data,
				searchQuery: studentSearch,
				onSearchChange: setStudentSearch,
				statusFilter: studentStatusFilter,
				onStatusFilterChange: setStudentStatusFilter,
				batchFilter: studentBatchFilter,
				onBatchFilterChange: setStudentBatchFilter,
				activeFilter: studentActiveFilter,
				onActiveFilterChange: setStudentActiveFilter,
				onSelectStudent: setSelectedStudentId,
				onOpenAddStudent: () => setStudentModalMode("add")
			})),
			activeTab === "batches" && /* @__PURE__ */ import_jsx_runtime.jsx(BatchesView, {
				data,
				classSummaries,
				batchSummaries,
				onSaveClass: handleSaveClass,
				onDeleteClass: handleDeleteClass,
				onSaveBatch: handleSaveBatch,
				onDeleteBatch: handleDeleteBatch,
				onSaveAttendance: handleSaveAttendance,
				onSelectStudent: handleOpenStudent
			}),
			activeTab === "accounts" && /* @__PURE__ */ import_jsx_runtime.jsx(AccountsView, {
				data,
				summary,
				classSummaries,
				batchSummaries,
				subTab: accountsSubTab,
				onSubTabChange: setAccountsSubTab,
				preselectedPayment,
				onClearPreselectedPayment: () => setPreselectedPayment(null),
				onRecordPayment: handleRecordPayment,
				onReversePayment: handleReversePayment,
				onCreateOtherFee: handleCreateOtherFee,
				onDeleteOtherFee: handleDeleteOtherFee,
				onAddExpense: handleAddExpense,
				onDeleteExpense: handleDeleteExpense,
				onOpenReceipt: setActiveReceipt,
				onSelectStudent: handleOpenStudent,
				onToast: showToast
			}),
			activeTab === "more" && /* @__PURE__ */ import_jsx_runtime.jsx(MoreView, {
				data,
				notificationCount: notifications.length,
				onOpenNotifications: () => setNotifOpen(true),
				onUpdateSettings: handleUpdateSettings,
				onRolloverMonth: handleRolloverMonth,
				onRestoreBackup: handleRestoreBackup,
				onMarkBackupDone: () => setData((prev) => ({
					...prev,
					settings: {
						...prev.settings,
						lastBackupAt: (/* @__PURE__ */ new Date()).toISOString()
					}
				})),
				onToast: showToast
			}),
			studentModalMode && /* @__PURE__ */ import_jsx_runtime.jsx(StudentFormModal, {
				classes: data.classes,
				batches: data.batches,
				initialStudent: studentModalMode === "edit" && selectedStudent ? selectedStudent : void 0,
				onSave: handleSaveStudent,
				onClose: () => setStudentModalMode(null)
			}),
			activeReceipt && /* @__PURE__ */ import_jsx_runtime.jsx(ReceiptModal, {
				receipt: activeReceipt,
				student: receiptStudent,
				ledger: receiptLedger,
				settings: data.settings,
				batchName: receiptStudent ? getBatchName(data.batches, receiptStudent.batchId) : "—",
				onClose: () => setActiveReceipt(null)
			}),
			smsStudent && /* @__PURE__ */ import_jsx_runtime.jsx(SMSComposerModal, {
				data,
				student: smsStudent,
				onToast: showToast,
				onClose: () => setSmsStudent(null)
			}),
			notifOpen && /* @__PURE__ */ import_jsx_runtime.jsx(NotificationCenterModal, {
				data,
				onOpenSMSComposer: (stu) => {
					setNotifOpen(false);
					setSmsStudent(stu);
				},
				onPayNow: handlePayNow,
				onSelectStudent: handleOpenStudent,
				onClose: () => setNotifOpen(false)
			}),
			toast && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				role: "status",
				"aria-live": "polite",
				className: "fixed left-1/2 -translate-x-1/2 bottom-20 lg:bottom-6 z-50 px-4 py-2.5 rounded-xl bg-[#11221B] text-white text-xs sm:text-sm font-medium shadow-lg whitespace-nowrap max-w-[90vw] truncate no-print",
				children: toast
			})
		]
	})] });
}
// src/main.tsx
import_client.createRoot(document.getElementById("root")).render(/* @__PURE__ */ import_jsx_runtime.jsx(App, {}));
