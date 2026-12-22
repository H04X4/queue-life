export const onRequest = ({request,env}) => env.REGISTRY.fetch(request)
